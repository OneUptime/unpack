import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Check, Cog, FileCode2, Ban, X } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Steps,
  Takeaways,
  Term,
  Toggle,
  Token,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: build a smaller, safer image                              */
/* ------------------------------------------------------------------ */

type Base = 'full' | 'slim' | 'alpine' | 'distroless';

const BASES: Record<Base, { tag: string; mb: number; shell: boolean; pkg: boolean; compilers: boolean; fetch: boolean }> = {
  full: { tag: 'node:20', mb: 1100, shell: true, pkg: true, compilers: true, fetch: true },
  slim: { tag: 'node:20-slim', mb: 200, shell: true, pkg: true, compilers: false, fetch: false },
  alpine: { tag: 'node:20-alpine', mb: 135, shell: true, pkg: true, compilers: false, fetch: true },
  distroless: { tag: 'distroless/nodejs20', mb: 160, shell: false, pkg: false, compilers: false, fetch: false },
};

function SizeLab() {
  const [base, setBase] = useState<Base>('full');
  const [multi, setMulti] = useState(false);
  const [ignore, setIgnore] = useState(false);
  const [nonRoot, setNonRoot] = useState(false);

  const b = BASES[base];
  const parts = [
    { key: 'base', label: `base: ${b.tag}`, mb: b.mb, cls: 'bg-ink-3/45' },
    { key: 'deps', label: multi ? 'production dependencies' : 'all dependencies, incl. dev tools', mb: multi ? 40 : 220, cls: 'bg-accent' },
    { key: 'code', label: multi ? 'built app' : 'source, tests and build output', mb: multi ? 3 : 14, cls: 'bg-ok' },
    { key: 'junk', label: '.git, local node_modules, logs, .env', mb: ignore ? 0 : 150, cls: 'bg-bad/70' },
  ];
  const total = parts.reduce((t, p) => t + p.mb, 0);
  const pullSeconds = (total * 8) / 100;
  const tools = [
    { label: 'a shell', on: b.shell },
    { label: 'a package manager', on: b.pkg },
    { label: 'compilers', on: b.compilers },
    { label: 'curl / wget', on: b.fetch },
    { label: 'your .env secrets', on: !ignore },
    { label: 'root user', on: !nonRoot },
  ];

  return (
    <Figure
      title="Trim the image"
      kind="play"
      onReset={() => {
        setBase('full');
        setMulti(false);
        setIgnore(false);
        setNonRoot(false);
      }}
      controls={
        <Controls>
          <Segmented
            label="Base image"
            value={base}
            onChange={setBase}
            size="sm"
            options={[
              { value: 'full', label: 'node:20' },
              { value: 'slim', label: '-slim' },
              { value: 'alpine', label: '-alpine' },
              { value: 'distroless', label: 'distroless' },
            ]}
          />
          <div className="flex flex-col gap-2.5">
            <Toggle label="Multi-stage build" checked={multi} onChange={setMulti} />
            <Toggle label=".dockerignore" checked={ignore} onChange={setIgnore} />
            <Toggle label="USER node (non-root)" checked={nonRoot} onChange={setNonRoot} />
          </div>
        </Controls>
      }
    >
      <div className="mx-auto max-w-[780px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[13px] font-medium text-ink-3">Image size</div>
            <div className="tabular text-[44px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {total >= 1000 ? `${(total / 1000).toFixed(2)} GB` : `${total} MB`}
            </div>
          </div>
          <div className="text-right">
            <div className="tabular text-[20px] font-semibold leading-none text-ink">{pullSeconds.toFixed(0)} s</div>
            <div className="mt-1 text-[12px] text-ink-3">to pull at 100 Mbit/s, on every new server</div>
          </div>
        </div>

        <div className="mt-4 flex h-10 w-full overflow-hidden rounded-xl border border-line-2 bg-surface-2">
          {parts.map((p) => (
            <motion.div
              key={p.key}
              className={`h-full ${p.cls} border-r border-surface last:border-0`}
              initial={false}
              animate={{ width: `${(p.mb / 1700) * 100}%` }}
              transition={{ type: 'spring', stiffness: 150, damping: 24 }}
              title={`${p.label}: ${p.mb} MB`}
            />
          ))}
        </div>
        <div className="mt-2.5 grid gap-x-5 gap-y-1.5 text-[12.5px] text-ink-3 sm:grid-cols-2">
          {parts.map((p) => (
            <span key={p.key} className={`inline-flex items-center gap-2 ${p.mb === 0 ? 'line-through opacity-50' : ''}`}>
              <span className={`size-3 shrink-0 rounded-[4px] ${p.cls}`} />
              <span className="truncate">{p.label}</span>
              <span className="tabular ml-auto font-mono text-ink-2">{p.mb} MB</span>
            </span>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-line-2 bg-surface p-4">
          <div className="mb-2.5 text-[13px] font-medium text-ink-2">What an attacker who gets in would find</div>
          <div className="flex flex-wrap gap-1.5">
            {tools.map((t) => (
              <Chip key={t.label} tone={t.on ? 'bad' : 'ok'} icon={t.on ? Check : X}>
                {t.label}
              </Chip>
            ))}
          </div>
        </div>
        <SceneLabel>Sizes are typical uncompressed sizes; they vary between versions. Check yours with <code>docker images</code>.</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: PID 1 and signals                                         */
/* ------------------------------------------------------------------ */

const pidSteps = [
  <>
    Inside a container your app usually runs as <b>PID 1</b>, and the kernel treats PID 1 specially: any signal it hasn’t
    set up a handler for is simply <b>ignored</b>.
  </>,
  <>
    So <code>docker stop</code> sends SIGTERM and… nothing happens, unless your code handles SIGTERM. Ten seconds later
    Docker gives up and sends <b>SIGKILL</b>.
  </>,
  <>
    Wrappers make it worse. If a shell script starts your app without <code>exec</code>, the script is PID 1 and doesn’t
    pass the signal on: your app never even hears it.
  </>,
  <>
    The fix: start your app directly (exec form, or <code>exec</code> in scripts) and <b>handle SIGTERM</b>. Or add a tiny
    init with <code>docker run --init</code>, which forwards signals and cleans up after child processes.
  </>,
];

function Proc({
  pid,
  name,
  tone = 'neutral',
  active,
  slot,
  sub,
}: {
  pid: number;
  name: string;
  tone?: 'neutral' | 'ok' | 'bad' | 'warn';
  active?: boolean;
  slot?: React.ReactNode;
  sub?: string;
}) {
  return (
    <Node
      icon={pid === 1 ? Cog : FileCode2}
      label={name}
      sub={sub ?? `PID ${pid}`}
      tone={tone}
      active={active}
      size="sm"
      slot={slot}
      className="w-full"
    />
  );
}

function Pid1Figure() {
  return (
    <Figure title="Why containers take 10 seconds to stop" steps={pidSteps}>
      {(step) => (
        <div className="mx-auto flex min-h-[260px] max-w-[460px] flex-col justify-center">
          <Group label="container" icon={Box} dashed={false} tone={step === 1 || step === 2 ? 'bad' : step === 3 ? 'ok' : 'neutral'} active>
            {step <= 1 && (
              <div className="grid gap-3">
                <Proc
                  pid={1}
                  name="node server.js"
                  sub="PID 1 · no SIGTERM handler"
                  tone={step === 1 ? 'bad' : 'neutral'}
                  active={step === 0}
                  slot={step === 1 ? <Token layoutId="sig" tone="bad">SIGTERM ignored</Token> : undefined}
                />
                {step === 1 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center font-mono text-[11.5px] text-bad">
                    …10 s later: SIGKILL · exit 137
                  </motion.div>
                )}
              </div>
            )}
            {step === 2 && (
              <div className="grid gap-2">
                <Proc
                  pid={1}
                  name="sh start.sh"
                  tone="bad"
                  slot={<Token layoutId="sig" tone="bad">SIGTERM stops here</Token>}
                />
                <div className="flex items-center justify-center gap-1.5 font-mono text-[11px] text-ink-4">
                  <Ban className="size-3.5 text-bad" /> not forwarded
                </div>
                <Proc pid={14} name="node server.js" sub="PID 14 · never told to stop" />
              </div>
            )}
            {step === 3 && (
              <div className="grid gap-2">
                <Proc pid={1} name="tini (--init)" sub="PID 1 · forwards signals" />
                <div className="text-center font-mono text-[11px] text-ok">↓ SIGTERM forwarded</div>
                <Proc
                  pid={7}
                  name="node server.js"
                  sub="PID 7 · handles SIGTERM"
                  tone="ok"
                  active
                  slot={<Token layoutId="sig" tone="ok">exits cleanly · 0.3 s</Token>}
                />
              </div>
            )}
          </Group>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ProductionImages() {
  return (
    <>
      <Lead>
        A production image should contain your app and what it needs to run, and nothing else. Every extra file is more to
        download on every deploy, more to patch, and more for an attacker to use if they ever get in.
      </Lead>

      <h2>Ship only what runs</h2>
      <p>
        Most bloated images come from three places: a big base image, build tools and dev dependencies that were only needed
        to compile the app, and stray files copied from your laptop. Fix each one and see what changes:
      </p>

      <SizeLab />

      <p>
        The base image is usually the biggest single choice. <code>-slim</code> and <code>-alpine</code> variants drop
        compilers and extras;{' '}
        <Term def="Images that contain only your app’s runtime and its libraries: no shell, no package manager. Popular ones are published by Google as gcr.io/distroless.">distroless</Term>{' '}
        images drop even the shell. Alpine uses a different C library (musl), which occasionally trips up native modules, so
        test before you switch.
      </p>

      <h2>Multi-stage builds: build fat, ship thin</h2>
      <p>
        A <b>multi-stage build</b> uses two (or more) <code>FROM</code> lines in one Dockerfile. The first stage has
        everything needed to build. The final stage starts fresh and copies in only the results, so compilers, dev
        dependencies and source files never reach production.
      </p>

      <CodeTabs
        tabs={[
          {
            label: 'Dockerfile',
            lang: 'dockerfile',
            highlight: [2, 10, 13, 14, 16, 18],
            code: `# Stage 1: build. Has compilers, dev dependencies and source.
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Stage 2: run. Only what production needs.
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
EXPOSE 3000
USER node
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "dist/server.js"]`,
          },
          {
            label: '.dockerignore',
            lang: 'ini',
            code: `# Never send these to the build
.git
node_modules
dist
*.log
.env
.env.*`,
          },
        ]}
      />

      <p>
        Three lines in the final stage are doing quiet but important work. <code>USER node</code> runs the app as an
        ordinary user, so a break-in doesn’t start as root. <code>HEALTHCHECK</code> lets Docker notice an app that is
        running but stuck. And <code>CMD</code> uses the exec form, a JSON list, which matters for the next section.
      </p>

      <Warning title="Secrets in layers are forever">
        If a build step copies <code>.env</code> or uses a token, that secret is baked into a layer, and anyone who can pull
        the image can dig it out, even if a later step deletes it. Keep secrets out of builds entirely, pass them at run time,
        or use BuildKit secret mounts:{' '}
        <code>RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci</code>.
      </Warning>

      <h2>Make your app a good PID 1</h2>
      <p>
        If your containers always take ten seconds to stop, your app isn’t hearing <code>docker stop</code>. Deploys get slower,
        and in-flight requests are cut off by SIGKILL instead of finishing. Here’s why:
      </p>

      <Pid1Figure />

      <p>
        Prefer the exec form, <code>CMD ["node", "server.js"]</code>. With the shell form, <code>CMD node server.js</code>,
        Docker starts your command through <code>/bin/sh -c</code>, which can end up sitting between Docker and your app. In
        startup scripts, finish with <code>exec node server.js</code> so your app replaces the script. Then handle the signal:
      </p>

      <CodeBlock
        lang="js"
        title="server.js"
        code={`const server = app.listen(3000);

process.on('SIGTERM', () => {
  // Stop accepting new connections; finish the requests already in flight.
  server.close(() => process.exit(0));
  // Give up before Docker's 10-second SIGKILL arrives.
  setTimeout(() => process.exit(1), 9000).unref();
});`}
      />

      <InProduction title="A production checklist">
        Orchestrators like Kubernetes send the same SIGTERM, wait a grace period (30 s by default), then SIGKILL, so these
        habits pay off everywhere.
      </InProduction>

      <Steps
        items={[
          { title: 'Pin your base image', body: <>Use a specific tag, ideally with its digest, and update it on purpose.</> },
          { title: 'Build in stages', body: <>Compile in one stage, copy only the results into a small final stage.</> },
          { title: 'Add a .dockerignore', body: <>Keep <code>.git</code>, local <code>node_modules</code> and <code>.env</code> out of the build.</> },
          { title: 'Run as a non-root user', body: <>Add <code>USER</code> to the final stage.</> },
          { title: 'Shut down cleanly', body: <>Exec-form <code>CMD</code>, handle SIGTERM, or run with <code>--init</code>.</> },
          { title: 'Report health', body: <>A <code>HEALTHCHECK</code>, or readiness and liveness probes in Kubernetes.</> },
          { title: 'Log to stdout and stderr', body: <>Let the platform collect logs; don’t write log files inside the container.</> },
          { title: 'Scan for vulnerabilities', body: <>Run <code>docker scout cves</code>, Trivy or Grype in CI, and rebuild when the base image is patched.</> },
        ]}
      />

      <Quiz
        question="Your containers always take almost exactly 10 seconds to stop. What’s the most likely cause?"
        options={[
          'The image is too large',
          'The app never receives or never handles SIGTERM, so Docker waits 10 s and sends SIGKILL',
          'The container has no memory limit',
          'The healthcheck is failing',
        ]}
        answer={1}
        explain="docker stop sends SIGTERM and waits 10 seconds before SIGKILL. A suspiciously exact 10-second stop means the signal was ignored: an app with no handler running as PID 1, or a wrapper script that didn’t forward it."
      />

      <Takeaways
        items={[
          <>Ship only what runs: a small base image, a <b>multi-stage build</b> and a <code>.dockerignore</code> cut size and attack surface.</>,
          <>Run as a <b>non-root user</b>, and never let secrets into an image layer.</>,
          <>Make your app a good <b>PID 1</b>: exec-form <code>CMD</code>, a SIGTERM handler (or <code>--init</code>), and a healthcheck.</>,
        ]}
      />
    </>
  );
}
