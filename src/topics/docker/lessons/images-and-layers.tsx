import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, FileCode2, Lock, Plus, RefreshCw } from 'lucide-react';
import {
  Arrow,
  Brick,
  Button,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Layers,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: docker build, one instruction at a time                   */
/* ------------------------------------------------------------------ */

const DOCKERFILE = `FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
CMD ["node", "server.js"]`;

const BUILD_LAYERS = [
  { key: 'base', label: 'node:20-alpine', meta: '~135 MB' },
  { key: 'workdir', label: 'WORKDIR /app', meta: '0 B' },
  { key: 'pkg', label: 'COPY package*.json', meta: '92 kB' },
  { key: 'deps', label: 'RUN npm ci', meta: '41 MB' },
  { key: 'src', label: 'COPY . .', meta: '1.2 MB' },
  { key: 'cmd', label: 'CMD node server.js', meta: '0 B' },
];

const buildSteps = [
  <>
    <code>FROM</code> starts from a <b>base image</b>: a tiny Alpine Linux with Node.js already installed. About 135 MB you
    didn’t have to build.
  </>,
  <>
    <code>WORKDIR</code> creates <code>/app</code> and moves into it. Steps that only change settings add an empty layer.
  </>,
  <>
    <code>COPY</code> adds just the dependency list first. Hold that thought: it’s the trick that makes rebuilds fast.
  </>,
  <>
    <code>RUN npm ci</code> installs the dependencies. <code>node_modules</code> is usually the biggest layer you add.
  </>,
  <>
    <code>COPY . .</code> adds your source code. It’s small, but it changes on every commit.
  </>,
  <>
    <code>CMD</code> records how to start the app. No files, just a note in the image’s settings.
  </>,
  <>
    Done: a stack of <b>read-only layers</b>, each named by a hash of its contents. About <b>177 MB</b> in total.
  </>,
];

function BuildFigure() {
  return (
    <Figure title="docker build, one line at a time" steps={buildSteps}>
      {(step) => {
        const built = Math.min(step + 1, BUILD_LAYERS.length);
        const items = BUILD_LAYERS.slice(0, built)
          .map((l, i) => ({
            ...l,
            state: (i === step ? 'active' : 'normal') as 'active' | 'normal',
          }))
          .reverse();
        return (
          <div className="mx-auto grid max-w-[780px] items-center gap-4 sm:grid-cols-[minmax(0,1.15fr)_auto_minmax(0,1fr)]">
            <CodeCard title="Dockerfile" lang="dockerfile" code={DOCKERFILE} highlight={step < 6 ? [step + 1] : []} />
            <div className="flex justify-center sm:w-24">
              <Arrow label="docker build" flow={step < 6} active />
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-ink-3">
                <span className="inline-flex items-center gap-1.5">
                  <Box className="size-3.5" /> image app:1.0
                </span>
                {step === 6 && <span className="text-accent-ink">≈ 177 MB</span>}
              </div>
              <Layers items={items} compact />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: many containers share one image                           */
/* ------------------------------------------------------------------ */

const shareSteps = [
  <>Start three containers from the same image. Docker does <b>not</b> make three copies of it.</>,
  <>
    All three read from the <b>same read-only layers</b> on disk. The image is stored once, however many containers use
    it.
  </>,
  <>
    Each container gets its own thin <b>writable layer</b> on top. Anything it writes goes there, invisible to the others.
  </>,
  <>
    When a container edits a file from the image, the file is first <b>copied up</b> into its writable layer and changed
    there. This is called copy-on-write: the image itself never changes.
  </>,
];

function SharedLayersFigure() {
  return (
    <Figure title="One image, many containers" steps={shareSteps}>
      {(step) => (
        <div className="mx-auto max-w-[680px]">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {['web-1', 'web-2', 'web-3'].map((name, i) => {
              const edited = step === 3 && i === 1;
              return (
                <Group key={name} label={name} icon={Box} active={step >= 2} dashed={false} className="!p-2 !pt-5 sm:!p-3 sm:!pt-6">
                  <Brick
                    size="sm"
                    label={
                      edited ? (
                        <>
                          <span className="sm:hidden">config</span>
                          <span className="hidden sm:inline">config.json</span>
                        </>
                      ) : step >= 2 ? (
                        'writable'
                      ) : (
                        '…'
                      )
                    }
                    state={step < 2 ? 'ghost' : edited ? 'active' : 'normal'}
                  />
                </Group>
              );
            })}
          </div>
          <div className="my-1 grid grid-cols-3 gap-2 sm:gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex justify-center">
                <Arrow dir="down" length={34} flow={step === 1} active={step >= 1} />
              </div>
            ))}
          </div>
          <Group label="image app:1.0 · read-only · stored once" icon={Lock} tone="accent" dashed={false} fill={step >= 1}>
            <div className="grid gap-1.5 sm:grid-cols-2">
              <Brick size="sm" label="COPY . ." meta="1.2 MB" state={step === 3 ? 'active' : 'normal'} />
              <Brick size="sm" label="RUN npm ci" meta="41 MB" />
              <Brick size="sm" label="COPY package*.json" meta="92 kB" />
              <Brick size="sm" label="node:20-alpine" meta="~135 MB" />
            </div>
          </Group>
          <SceneLabel>
            {step === 3 ? (
              <>
                <b>web-2</b> now has its own copy of <code>config.json</code>. web-1, web-3 and the image still see the
                original.
              </>
            ) : (
              <>Disk used by the image: 177 MB, no matter how many containers run.</>
            )}
          </SceneLabel>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the build cache                                           */
/* ------------------------------------------------------------------ */

type Change = 'none' | 'code' | 'deps';
type Order = 'naive' | 'smart';

interface Instr {
  text: string;
  /** Which edits change the files or text this step uses directly. */
  touchedBy: Change[];
  seconds: number;
}

const ORDERS: Record<Order, Instr[]> = {
  naive: [
    { text: 'FROM node:20-alpine', touchedBy: [], seconds: 0 },
    { text: 'WORKDIR /app', touchedBy: [], seconds: 0.1 },
    { text: 'COPY . .', touchedBy: ['code', 'deps'], seconds: 0.4 },
    { text: 'RUN npm ci --omit=dev', touchedBy: [], seconds: 38.2 },
    { text: 'CMD ["node", "server.js"]', touchedBy: [], seconds: 0.1 },
  ],
  smart: [
    { text: 'FROM node:20-alpine', touchedBy: [], seconds: 0 },
    { text: 'WORKDIR /app', touchedBy: [], seconds: 0.1 },
    { text: 'COPY package*.json ./', touchedBy: ['deps'], seconds: 0.2 },
    { text: 'RUN npm ci --omit=dev', touchedBy: [], seconds: 38.2 },
    { text: 'COPY . .', touchedBy: ['code', 'deps'], seconds: 0.4 },
    { text: 'CMD ["node", "server.js"]', touchedBy: [], seconds: 0.1 },
  ],
};

function planBuild(order: Order, change: Change) {
  const steps = ORDERS[order];
  const firstMiss = change === 'none' ? -1 : steps.findIndex((s) => s.touchedBy.includes(change));
  return steps.map((s, i) => ({ ...s, rebuilt: firstMiss >= 0 && i >= firstMiss }));
}

function CacheLab() {
  const [order, setOrder] = useState<Order>('naive');
  const [change, setChange] = useState<Change>('code');
  const [run, setRun] = useState(0);
  const rows = planBuild(order, change);
  const total = rows.reduce((t, r) => t + (r.rebuilt ? r.seconds : 0), 0) + 0.3;
  const other = planBuild(order === 'naive' ? 'smart' : 'naive', change).reduce((t, r) => t + (r.rebuilt ? r.seconds : 0), 0) + 0.3;

  const pick = (c: Change) => {
    setChange(c);
    setRun((n) => n + 1);
  };

  return (
    <Figure
      title="Why the order of lines matters"
      kind="sim"
      controls={
        <Controls>
          <Segmented
            label="Dockerfile"
            value={order}
            onChange={(v) => {
              setOrder(v);
              setRun((n) => n + 1);
            }}
            options={[
              { value: 'naive', label: 'Copy everything first' },
              { value: 'smart', label: 'Dependencies first' },
            ]}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Then rebuild after you…</span>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={change === 'code' ? 'primary' : 'secondary'} icon={FileCode2} onClick={() => pick('code')}>
                edit server.js
              </Button>
              <Button size="sm" variant={change === 'deps' ? 'primary' : 'secondary'} icon={Plus} onClick={() => pick('deps')}>
                add a dependency
              </Button>
              <Button size="sm" variant={change === 'none' ? 'primary' : 'secondary'} icon={RefreshCw} onClick={() => pick('none')}>
                change nothing
              </Button>
            </div>
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] items-start gap-6 md:grid-cols-[minmax(0,1fr)_200px]">
        <div className="overflow-hidden rounded-2xl border border-line-2 bg-surface font-mono text-[12.5px] shadow-sm">
          <div className="border-b border-line bg-surface-2/60 px-3.5 py-2 text-[11px] text-ink-3">$ docker build -t app:1.1 .</div>
          {rows.map((r, i) => (
            <motion.div
              key={`${run}-${order}-${i}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.12, duration: 0.25 }}
              className={`flex items-center gap-2 border-b border-line px-3 py-2 last:border-0 sm:gap-3 sm:px-3.5 ${r.rebuilt ? 'bg-accent-soft' : ''}`}
            >
              <span className="hidden w-9 shrink-0 text-ink-4 sm:inline">
                {i + 1}/{rows.length}
              </span>
              <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${r.rebuilt ? 'text-ink' : 'text-ink-3'}`}>{r.text}</span>
              <span
                className={`shrink-0 rounded-full px-2 py-[2px] text-[10.5px] font-semibold ${r.rebuilt ? 'bg-accent text-on-accent' : 'bg-ok-soft text-ok'}`}
              >
                {r.rebuilt ? 'RUN' : 'CACHED'}
              </span>
              <span className="tabular w-10 shrink-0 text-right text-ink-3 sm:w-12">{r.rebuilt ? `${r.seconds.toFixed(1)}s` : '—'}</span>
            </motion.div>
          ))}
        </div>
        <div className="grid gap-5 rounded-2xl border border-line-2 bg-surface p-4 shadow-sm">
          <Stat value={`${total.toFixed(1)}s`} label="this build" tone={total > 10 ? 'bad' : 'ok'} size="lg" />
          <Stat value={`${other.toFixed(1)}s`} label="with the other Dockerfile" size="sm" />
        </div>
      </div>
      <SceneLabel>
        Docker reuses a step only if the instruction <b>and every step before it</b> are unchanged. Once one step misses the
        cache, everything after it runs again.
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ImagesAndLayers() {
  return (
    <>
      <Lead>
        An image is not a mysterious blob. It’s a stack of folders, each holding the files one line of your Dockerfile added
        or changed. Stack them up and you get the complete filesystem your app sees when it runs.
      </Lead>

      <h2>Watch an image being built</h2>
      <p>
        A <Term def="A text file with step-by-step instructions for building an image. Each instruction becomes a layer.">Dockerfile</Term>{' '}
        is a recipe. <code>docker build</code> runs it top to bottom, and every instruction that changes files produces a new{' '}
        <b>layer</b>: a snapshot of just what that step added or changed.
      </p>

      <BuildFigure />

      <p>
        Each layer is identified by a hash of its contents, like <code>sha256:3f1c…</code>. Same contents, same hash. That
        simple rule powers everything else in this lesson: sharing, caching and fast downloads.
      </p>

      <h2>Why layers? Because they’re shared</h2>
      <p>
        Because layers never change, Docker can safely share them. Two images built on <code>node:20-alpine</code> store that
        base once. A hundred containers started from one image all read the same files. When you pull an image, Docker only
        downloads the layers you don’t already have.
      </p>

      <SharedLayersFigure />

      <Deeper title="How do separate layers look like one folder?">
        <p>
          Docker stacks layers with a union filesystem called <b>overlayfs</b>. The image layers are the read-only “lower”
          directories, the container’s writable layer is the “upper” directory, and the container sees a merged view of all
          of them.
        </p>
        <p>
          Reading a file searches from the top layer down and returns the first match. Deleting a file that lives in a lower
          layer can’t really delete it, because that layer is read-only, so overlayfs writes a small <i>whiteout</i> marker in
          the upper layer that hides it. You can see the real directories with{' '}
          <code>docker inspect --format '{'{{json .GraphDriver.Data}}'}' web</code>.
        </p>
      </Deeper>

      <h2>The build cache: why order matters</h2>
      <p>
        Here’s the practical payoff. Before running a step, Docker checks whether it has already built a layer from the
        same instruction, on top of the same parent layer, with the same input files. If so, it reuses it instantly. If not,
        that step and every step after it run again.
      </p>
      <p>So put the things that change least at the top, and the things that change most at the bottom. Try it:</p>

      <CacheLab />

      <p>
        Copying everything first means every code change invalidates the <code>npm ci</code> layer, so you wait for a full
        dependency install on every build. Copying the dependency list first means the slow step only runs when your
        dependencies actually change.
      </p>

      <h2>See the layers yourself</h2>
      <p>
        <code>docker history</code> lists every layer in an image, newest first, with the instruction that created it and
        its size:
      </p>

      <CodeBlock
        lang="bash"
        code={`$ docker history app:1.0
IMAGE          CREATED BY                               SIZE
9c1e5a0f3b2d   CMD ["node" "server.js"]                 0B
<missing>      COPY . . # buildkit                      1.2MB
<missing>      RUN /bin/sh -c npm ci --omit=dev         41.3MB
<missing>      COPY package.json package-lock.json ./   92.4kB
<missing>      WORKDIR /app                             0B
<missing>      …the node:20-alpine layers…              135MB`}
      />

      <Warning title="Deleting a file later doesn’t make the image smaller">
        Layers only ever add. If one step installs 300 MB of build tools and a later step deletes them, the tools are still
        in the earlier layer: the later one just hides them. Clean up in the <b>same</b> <code>RUN</code> step, or better,
        use a multi-stage build (covered in the production lesson).
      </Warning>

      <CodeBlock
        lang="dockerfile"
        title="Dockerfile"
        code={`# Bad: the build tools still ship inside the image
RUN apt-get update && apt-get install -y build-essential
RUN make
RUN apt-get purge -y build-essential

# Good: install, use and remove in one layer
RUN apt-get update && apt-get install -y build-essential \\
 && make \\
 && apt-get purge -y build-essential \\
 && rm -rf /var/lib/apt/lists/*`}
      />

      <InProduction title="Tags move; digests don’t">
        A tag like <code>node:20-alpine</code> is a movable label: next week it may point at a different image with new
        patches. For builds you can reproduce exactly, pin the digest, the image’s content hash:{' '}
        <code>FROM node:20-alpine@sha256:…</code>. Then let a bot such as Renovate or Dependabot open a pull request when a
        newer one is out.
      </InProduction>

      <Quiz
        question="With the dependencies-first Dockerfile, you change one line in server.js and rebuild. What runs again?"
        options={[
          'Every step, starting from FROM',
          'Only COPY . . and the steps after it',
          'Only RUN npm ci',
          'Nothing: Docker picks up code changes when the container starts',
        ]}
        answer={1}
        explain="A step is reused when its instruction, its input files and everything before it are unchanged. Your edit only changes the files copied by COPY . ., so that layer and the ones after it rebuild, while the slow npm ci layer comes straight from the cache."
      />

      <Takeaways
        items={[
          <>An image is a <b>stack of read-only layers</b>, roughly one per Dockerfile instruction, each named by a hash of its contents.</>,
          <>Containers share those layers and add a thin <b>writable layer</b> on top; changes are copy-on-write and never touch the image.</>,
          <>Order your Dockerfile from <b>least to most often changed</b> so the build cache can skip the slow steps.</>,
        ]}
      />
    </>
  );
}
