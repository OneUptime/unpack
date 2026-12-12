import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Database, FileCode2, FolderOpen, HardDrive, Laptop, PenLine, Play, Trash2 } from 'lucide-react';
import {
  Arrow,
  Brick,
  Button,
  CodeTabs,
  Controls,
  Figure,
  Group,
  InProduction,
  Lead,
  Note,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Table,
  Takeaways,
  Term,
  Token,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: where does the data live?                                 */
/* ------------------------------------------------------------------ */

type Mode = 'none' | 'volume' | 'bind';
type Phase = 'fresh' | 'written' | 'removed' | 'new';

const MOUNT_PATH = '/app/data';

function DataLab() {
  const [mode, setMode] = useState<Mode>('none');
  const [phase, setPhase] = useState<Phase>('fresh');
  const survives = mode !== 'none';
  const hasData = phase === 'written' || (phase === 'removed' && survives) || (phase === 'new' && survives);
  const containerName = phase === 'new' ? 'app-2' : 'app-1';
  const containerGone = phase === 'removed';

  const reset = (m: Mode = mode) => {
    setMode(m);
    setPhase('fresh');
  };

  const dataBrick = (key: string) => (
    <Brick key={key} layoutId="notes-db" icon={Database} label="notes.db" meta="3 notes" state="active" size="sm" />
  );

  const storage =
    mode === 'none' ? (
      <Group label="outside the container" icon={HardDrive} className="w-full sm:max-w-[250px]" dim>
        <div className="py-2 text-center font-mono text-[11.5px] text-ink-4">nothing mounted</div>
      </Group>
    ) : (
      <Group
        label={mode === 'volume' ? 'named volume “notes-data”' : 'host folder ./data'}
        icon={mode === 'volume' ? HardDrive : FolderOpen}
        tone="accent"
        dashed={false}
        fill
        className="w-full sm:max-w-[250px]"
      >
        <div className="mb-2 truncate font-mono text-[10.5px] text-ink-3">
          {mode === 'volume' ? '/var/lib/docker/volumes/notes-data' : '~/projects/notes/data'}
        </div>
        {hasData ? dataBrick('ext') : <Brick label="empty" state="ghost" size="sm" />}
      </Group>
    );

  const verdict =
    phase === 'new' ? (
      survives ? (
        <>
          <b>app-2 sees all 3 notes.</b> The database file lived outside the container, so it outlived it.
        </>
      ) : (
        <>
          <b>app-2 starts empty.</b> notes.db lived in app-1’s writable layer and was deleted along with it.
        </>
      )
    ) : phase === 'removed' ? (
      survives ? (
        <>The container is gone, but the data is still sitting in the {mode === 'volume' ? 'volume' : 'host folder'}.</>
      ) : (
        <>The container is gone, and its writable layer, with your notes, went with it.</>
      )
    ) : phase === 'written' ? (
      <>
        The app saved 3 notes to <code>{MOUNT_PATH}/notes.db</code>.{' '}
        {survives ? 'That path is a mount, so they landed outside the container.' : 'With nothing mounted, they landed in the container’s writable layer.'}
      </>
    ) : (
      <>Pick where the data should live, then save some notes and remove the container.</>
    );

  return (
    <Figure
      title="Where does the data live?"
      kind="sim"
      onReset={() => reset()}
      controls={
        <Controls>
          <Segmented
            label="Start the notes app with…"
            value={mode}
            onChange={(m) => reset(m)}
            options={[
              { value: 'none', label: 'No volume' },
              { value: 'volume', label: 'Named volume' },
              { value: 'bind', label: 'Bind mount' },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={PenLine} variant="secondary" disabled={phase !== 'fresh'} onClick={() => setPhase('written')}>
              1. Save 3 notes
            </Button>
            <Button size="sm" icon={Trash2} variant="danger" disabled={phase !== 'written'} onClick={() => setPhase('removed')}>
              2. docker rm -f app-1
            </Button>
            <Button size="sm" icon={Play} variant="secondary" disabled={phase !== 'removed'} onClick={() => setPhase('new')}>
              3. Start app-2
            </Button>
          </div>
        </Controls>
      }
    >
      <div className="mx-auto max-w-[720px]">
        <Group label="your machine" icon={Laptop} dashed={false}>
          <Row gap={4} align="stretch">
            <Group
              label={containerGone ? 'container removed' : `container ${containerName}`}
              icon={Box}
              active={!containerGone}
              dashed={containerGone}
              className="w-full sm:max-w-[260px]"
            >
              {containerGone ? (
                <div className="py-6 text-center font-mono text-[11.5px] text-ink-4">deleted</div>
              ) : (
                <div className="grid gap-1.5">
                  <Brick icon={Box} label="notes-app:1.0" size="sm" />
                  <div className="mt-1 font-mono text-[10.5px] text-ink-3">writable layer</div>
                  {!survives && phase === 'written' ? dataBrick('layer') : <Brick label="(nothing here)" state="ghost" size="sm" />}
                  {survives && (
                    <div className="mt-1 truncate font-mono text-[10.5px] text-accent-ink">mount → {MOUNT_PATH}</div>
                  )}
                </div>
              )}
            </Group>
            <Arrow label={survives ? 'mounted at' : undefined} active={survives && !containerGone} dashed={!survives || containerGone} />
            {storage}
          </Row>
        </Group>
        <SceneLabel className="min-h-[3em]">
          <motion.span key={`${mode}-${phase}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {verdict}
          </motion.span>
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: bind mounts for live editing                              */
/* ------------------------------------------------------------------ */

const bindSteps = [
  <>
    Mount your project folder into the container with <code>-v "$(pwd)":/app</code>. Both sides now point at the{' '}
    <b>same files</b>.
  </>,
  <>
    You change <code>server.js</code> in your editor, on your machine…
  </>,
  <>
    …and the container sees the change instantly. It isn’t a copy: it’s the very same file on disk.
  </>,
  <>
    A file watcher such as <code>node --watch</code> restarts the app. No rebuild, no new image: a fast loop for development.
  </>,
];

function BindMountFigure() {
  return (
    <Figure title="Bind mounts: edit on your laptop, run in the container" steps={bindSteps}>
      {(step) => {
        const v = step >= 1 ? 'v2' : 'v1';
        return (
          <Row gap={4} align="stretch">
            <Group label="your laptop · ~/projects/shop" icon={Laptop} dashed={false} active={step === 1} className="w-full sm:max-w-[280px]">
              <div className="grid gap-1.5">
                <Brick
                  icon={FileCode2}
                  label="server.js"
                  meta={step >= 1 ? 'edited' : undefined}
                  state={step === 1 ? 'active' : 'normal'}
                  size="sm"
                />
                <Brick label="package.json" size="sm" />
                <Brick label="public/" size="sm" />
              </div>
              <div className="mt-3 text-center">
                {step === 1 ? <Token layoutId="bind-v">{v}</Token> : <span className="font-mono text-[10.5px] text-ink-4">VS Code</span>}
              </div>
            </Group>
            <Arrow both label="same files" flow={step === 1 || step === 2} active />
            <Group label="container · /app" icon={Box} dashed={false} active={step >= 2} className="w-full sm:max-w-[280px]">
              <div className="grid gap-1.5">
                <Brick icon={FileCode2} label="server.js" meta={step >= 2 ? 'edited' : undefined} state={step === 2 ? 'active' : 'normal'} size="sm" />
                <Brick label="package.json" size="sm" />
                <Brick label="public/" size="sm" />
              </div>
              <div className="mt-3 text-center">
                {step >= 2 ? (
                  <Token layoutId="bind-v" tone={step === 3 ? 'ok' : 'accent'}>
                    {step === 3 ? 'restarted · v2' : v}
                  </Token>
                ) : (
                  <span className="font-mono text-[10.5px] text-ink-4">node --watch server.js</span>
                )}
              </div>
            </Group>
          </Row>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Volumes() {
  return (
    <>
      <Lead>
        Containers are meant to be disposable: when something changes, you replace them instead of fixing them. That’s
        wonderful for code and terrible for data, unless you keep the data somewhere the container can’t take with it.
      </Lead>

      <h2>The writable layer dies with the container</h2>
      <p>
        Remember the thin writable layer every container gets? It’s convenient, but it belongs to that one container. Remove
        the container and the layer goes too. An app that keeps its database file there loses everything the moment you
        upgrade it, because upgrading a container means replacing it.
      </p>
      <p>
        The fix is a <b>mount</b>: you attach storage from outside the container at a path inside it. The app writes to the
        same path as always; the files just land somewhere safer. Here’s a small notes app that saves a SQLite file in{' '}
        <code>/app/data</code>. Try all three options:
      </p>

      <DataLab />

      <h2>Three kinds of mounts</h2>
      <p>
        A <Term def="Storage that Docker creates and manages for you, kept in its own area on the host. You refer to it by name.">named volume</Term>{' '}
        is the default choice for data. Docker creates it, keeps it in its own storage area and handles permissions. A{' '}
        <b>bind mount</b> maps a folder you choose. A <b>tmpfs mount</b> lives only in memory.
      </p>

      <Table
        highlightCol={1}
        head={['', 'Named volume', 'Bind mount', 'tmpfs mount']}
        rows={[
          ['Lives in', 'Docker’s storage area', 'Any host folder you choose', 'Memory only'],
          ['Survives docker rm', 'Yes', 'Yes', 'No'],
          ['Best for', 'Databases and app data', 'Source code and config in development', 'Secrets and scratch files'],
          [
            'Example',
            <code key="v">-v pgdata:/var/lib/postgresql/data</code>,
            <code key="b">-v "$(pwd)":/app</code>,
            <code key="t">--tmpfs /tmp</code>,
          ],
        ]}
      />

      <CodeTabs
        tabs={[
          {
            label: 'docker run',
            lang: 'bash',
            code: `# Named volume: Docker creates "pgdata" the first time it's used
docker run -d --name db \\
  -e POSTGRES_PASSWORD=secret \\
  -v pgdata:/var/lib/postgresql/data \\
  postgres:16

# Bind mount: your current folder appears at /app, read-only
docker run -d --name web -v "$(pwd)":/app:ro nginx:alpine

# See and clean up volumes
docker volume ls
docker volume inspect pgdata`,
          },
          {
            label: 'compose.yaml',
            lang: 'yaml',
            code: `services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: secret
    volumes:
      - pgdata:/var/lib/postgresql/data   # named volume
  web:
    build: .
    volumes:
      - ./src:/app/src                     # bind mount for live editing

volumes:
  pgdata: {}`,
          },
        ]}
      />

      <h2>Bind mounts make development fast</h2>
      <p>
        Rebuilding an image for every code change is slow. In development, mount your source folder into the container
        instead, and changes show up immediately:
      </p>

      <BindMountFigure />

      <Warning title="A mount hides what the image has at that path">
        Mounting a folder at <code>/app</code> replaces whatever the image had in <code>/app</code>, including a{' '}
        <code>node_modules</code> folder you installed during the build. If your app suddenly can’t find its dependencies,
        that’s why. A common fix is an extra anonymous volume that keeps the image’s copy:{' '}
        <code>-v /app/node_modules</code>.
      </Warning>

      <Note title="Some images create a volume for you">
        Images like the official <code>postgres</code> image declare a <code>VOLUME</code> for their data folder, so Docker
        attaches an <i>anonymous</i> volume even if you don’t ask for one. It isn’t deleted by a plain <code>docker rm</code>,
        but a new container gets a brand-new, empty one, so your data looks gone anyway. Give the volume a name and you can
        attach it to the next container.
      </Note>

      <Note title="Deleting volumes deletes data">
        Volumes outlive containers on purpose, so Docker never removes them by accident. But <code>docker volume rm</code>,{' '}
        <code>docker volume prune</code> and <code>docker compose down -v</code> really do delete them, with no undo.
      </Note>

      <InProduction title="Treat volumes like disks: back them up">
        A volume is only as safe as the machine it lives on. For databases, use the database’s own backup tool (for example{' '}
        <code>pg_dump</code>), which produces a consistent snapshot. In orchestrators like Kubernetes, the same idea becomes a
        persistent volume backed by network storage, so the data can follow a container to another machine.
      </InProduction>

      <Quiz
        question="Your app saves a SQLite file at /app/data/notes.db. You run it without any volume, add some notes, then run docker rm -f app and start a new container from the same image. What happens to the notes?"
        options={[
          'They’re still there: the app saved them to disk',
          'They’re gone: they lived in the old container’s writable layer',
          'They were saved into the image',
          'Docker moved them into a volume automatically',
        ]}
        answer={1}
        explain="The app did save to disk, but “disk” was the container’s own writable layer, which docker rm deletes. The new container starts from the clean image. With -v notes-data:/app/data the file would live in a volume, and the new container would see it."
      />

      <Takeaways
        items={[
          <>A container’s writable layer <b>dies with the container</b>. Never keep data you care about there.</>,
          <>Use <b>named volumes</b> for data, <b>bind mounts</b> to share a host folder in development, and <b>tmpfs</b> for in-memory scratch space.</>,
          <>A mount <b>replaces</b> what the image has at that path, and deleting a volume deletes its data: back it up like any disk.</>,
        ]}
      />
    </>
  );
}
