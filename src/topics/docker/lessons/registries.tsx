import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CloudUpload, Hash, Laptop, Package, Rocket, Server, Tag } from 'lucide-react';
import {
  Brick,
  Button,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Sequence,
  Takeaways,
  Term,
  Toggle,
  Warning,
  type BrickState,
  type SeqActor,
  type SeqMessage,
  type Tone,
} from '../../../learn';

const EYEBROW = 'mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3';

/* ------------------------------------------------------------------ */
/* Figure 1: take an image name apart                                  */
/* ------------------------------------------------------------------ */

interface ImageName {
  key: string;
  chip: string;
  typed: string;
  registry: string;
  registryName: string;
  namespace?: string;
  repo: string;
  tag?: string;
  digest?: string;
  /** Parts Docker fills in when you leave them out. */
  added: ('registry' | 'namespace' | 'tag')[];
  api: string;
  note: React.ReactNode;
}

const NAMES: ImageName[] = [
  {
    key: 'short',
    chip: 'nginx',
    typed: 'nginx',
    registry: 'docker.io',
    registryName: 'Docker Hub',
    namespace: 'library',
    repo: 'nginx',
    tag: 'latest',
    added: ['registry', 'namespace', 'tag'],
    api: 'https://registry-1.docker.io/v2/library/nginx/manifests/latest',
    note: (
      <>
        Three parts were filled in for you. No host means <b>Docker Hub</b>, official images live under{' '}
        <code>library/</code>, and no tag means <code>latest</code>.
      </>
    ),
  },
  {
    key: 'tag',
    chip: 'node:22-alpine',
    typed: 'node:22-alpine',
    registry: 'docker.io',
    registryName: 'Docker Hub',
    namespace: 'library',
    repo: 'node',
    tag: '22-alpine',
    added: ['registry', 'namespace'],
    api: 'https://registry-1.docker.io/v2/library/node/manifests/22-alpine',
    note: (
      <>
        After the colon comes the <b>tag</b>. This one means “Node.js 22 on Alpine Linux”, but only by convention: the
        publisher picks tag names, and Docker gives them no meaning.
      </>
    ),
  },
  {
    key: 'org',
    chip: 'acme/worker:2.1',
    typed: 'acme/worker:2.1',
    registry: 'docker.io',
    registryName: 'Docker Hub',
    namespace: 'acme',
    repo: 'worker',
    tag: '2.1',
    added: ['registry'],
    api: 'https://registry-1.docker.io/v2/acme/worker/manifests/2.1',
    note: (
      <>
        One slash, and no dot before it: <code>acme</code> is a <b>namespace</b> on Docker Hub, a user or an organization.
        Only official images go without one.
      </>
    ),
  },
  {
    key: 'ghcr',
    chip: 'ghcr.io/acme/api:1.4',
    typed: 'ghcr.io/acme/api:1.4',
    registry: 'ghcr.io',
    registryName: 'GitHub',
    namespace: 'acme',
    repo: 'api',
    tag: '1.4',
    added: [],
    api: 'https://ghcr.io/v2/acme/api/manifests/1.4',
    note: (
      <>
        When the first part contains a dot or a port, or is <code>localhost</code>, it’s a <b>registry host</b>. This image
        lives on GitHub’s registry, and Docker Hub is never asked.
      </>
    ),
  },
  {
    key: 'ecr',
    chip: 'Amazon ECR',
    typed: '123456789012.dkr.ecr.eu-west-1.amazonaws.com/api:1.4',
    registry: '123456789012.dkr.ecr.eu-west-1.amazonaws.com',
    registryName: 'Amazon ECR',
    repo: 'api',
    tag: '1.4',
    added: [],
    api: 'https://123456789012.dkr.ecr.eu-west-1.amazonaws.com/v2/api/manifests/1.4',
    note: (
      <>
        Cloud registries put your account and region in the host name. The rest reads the same way: repository{' '}
        <code>api</code>, tag <code>1.4</code>.
      </>
    ),
  },
  {
    key: 'digest',
    chip: '@sha256 digest',
    typed: 'ghcr.io/acme/api@sha256:7d4e2f…',
    registry: 'ghcr.io',
    registryName: 'GitHub',
    namespace: 'acme',
    repo: 'api',
    digest: 'sha256:7d4e2f…',
    added: [],
    api: 'https://ghcr.io/v2/acme/api/manifests/sha256:7d4e2f…',
    note: (
      <>
        <code>@sha256:…</code> names the image by its <b>digest</b>, a hash of its contents. It needs no tag and can never
        point at different bytes. (A real digest has 64 hex characters.)
      </>
    ),
  },
];

type PartKind = 'registry' | 'repo' | 'version';

const PART_CLS: Record<PartKind, string> = {
  registry: 'border-info-line bg-info-soft text-info',
  repo: 'border-accent-line bg-accent-soft text-accent-ink',
  version: 'border-line-3 bg-surface-2 text-ink',
};

const PART_TEXT: Record<PartKind, string> = {
  registry: 'text-info',
  repo: 'text-accent-ink',
  version: 'text-ink',
};

interface NamePart {
  label: string;
  value: string;
  kind: PartKind;
  /** The character in front of this part. */
  sep: string;
  note?: string;
  added: boolean;
}

function nameParts(n: ImageName): NamePart[] {
  const parts: NamePart[] = [
    {
      label: 'registry',
      value: n.registry,
      kind: 'registry',
      sep: '',
      note: n.registryName,
      added: n.added.includes('registry'),
    },
  ];
  if (n.namespace)
    parts.push({ label: 'namespace', value: n.namespace, kind: 'repo', sep: '/', added: n.added.includes('namespace') });
  parts.push({ label: 'repository', value: n.repo, kind: 'repo', sep: '/', added: false });
  if (n.tag) parts.push({ label: 'tag', value: n.tag, kind: 'version', sep: ':', added: n.added.includes('tag') });
  if (n.digest) parts.push({ label: 'digest', value: n.digest, kind: 'version', sep: '@', added: false });
  return parts;
}

function FullName({ n }: { n: ImageName }) {
  const parts = nameParts(n);
  return (
    <div>
      <div className="break-all rounded-xl border border-line-2 bg-surface px-3 py-2.5 font-mono text-[13.5px] leading-[2.1] shadow-xs sm:text-[15px]">
        {parts.map((p) => (
          <React.Fragment key={p.label}>
            {p.sep && <span className="px-px text-ink-4">{p.sep}</span>}
            <span
              className={[
                'rounded-md border px-1 py-[3px] transition-colors duration-300',
                p.added ? 'border-dashed border-line-3 bg-transparent text-ink-3' : PART_CLS[p.kind],
              ].join(' ')}
            >
              {p.value}
            </span>
          </React.Fragment>
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1.5">
        {parts.map((p) => (
          <React.Fragment key={p.label}>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">{p.label}</dt>
            <dd className="min-w-0 break-all text-[12.5px] text-ink-3">
              <span className={`font-mono text-[12.5px] ${p.added ? 'text-ink-2' : PART_TEXT[p.kind]}`}>{p.value}</span>
              {p.note && <span> · {p.note}</span>}
              {p.added && <span> · filled in by Docker</span>}
            </dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
}

function NameLab() {
  const [key, setKey] = useState(NAMES[0].key);
  const n = NAMES.find((x) => x.key === key) ?? NAMES[0];
  return (
    <Figure
      title="Take an image name apart"
      kind="play"
      controls={
        <Controls>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Pick a name</span>
            <div className="flex flex-wrap gap-1.5">
              {NAMES.map((x) => {
                const on = x.key === key;
                return (
                  <button
                    key={x.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setKey(x.key)}
                    className={[
                      'rounded-full border px-3 py-1 font-mono text-[12px] transition-colors',
                      on
                        ? 'border-accent-line bg-accent-soft text-accent-ink'
                        : 'border-line-2 bg-surface text-ink-3 hover:border-line-3 hover:text-ink-2',
                    ].join(' ')}
                  >
                    {x.chip}
                  </button>
                );
              })}
            </div>
          </div>
        </Controls>
      }
    >
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-6">
        <div>
          <div className={EYEBROW}>You type</div>
          <div className="break-all rounded-xl border border-line-2 bg-surface px-3.5 py-2.5 font-mono text-[13px] text-ink shadow-xs">
            <span className="select-none text-ink-4">$ </span>docker pull {n.typed}
          </div>
        </div>

        <div>
          <div className={EYEBROW}>Docker reads</div>
          <FullName n={n} />
        </div>

        <div>
          <div className={EYEBROW}>First request it sends</div>
          <div className="break-all font-mono text-[12px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink-3">GET </span>
            {n.api}
          </div>
        </div>

        <SceneLabel className="!mt-0 min-h-[3.2em]">{n.note}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: what docker pull does                                     */
/* ------------------------------------------------------------------ */

const PULL_ACTORS: SeqActor[] = [
  { key: 'you', label: 'docker', sub: 'your machine', icon: Laptop },
  { key: 'reg', label: 'ghcr.io', sub: 'registry', icon: Server, tone: 'info' },
];

const PULL_MESSAGES: SeqMessage[] = [
  { from: 'you', to: 'reg', label: 'GET manifest 1.4' },
  { from: 'reg', to: 'you', label: 'manifest.json', reply: true },
  { from: 'you', to: 'you', label: 'have 1 of 3' },
  { from: 'you', to: 'reg', label: 'GET 2 blobs' },
  { from: 'reg', to: 'you', label: '2 blobs (gzip)', reply: true },
  { from: 'you', to: 'you', label: 'verify sha256' },
];

/** Index of the last message shown at each step. */
const PULL_LAST = [0, 1, 2, 4, 5];

const PULL_LAYERS = [
  { id: 'a2318d6c47ec', what: 'base OS', size: '3.6 MB' },
  { id: '7c2e8f1b9d3a', what: 'runtime', size: '41 MB' },
  { id: '4f9a0b6e2c18', what: 'your app', size: '2.1 MB' },
];

const PULL_OUTPUT = [
  '$ docker pull ghcr.io/acme/api:1.4',
  '1.4: Pulling from acme/api',
  'a2318d6c47ec: Already exists',
  '7c2e8f1b9d3a: Pull complete',
  '4f9a0b6e2c18: Pull complete',
  'Digest: sha256:7d4e2f5c9a1b8e3d6f0c4a7b2e9d1c5f8a3b6e0d4c7f2a9b5e8d1c4f7a0b3e6d',
  'Status: Downloaded newer image for ghcr.io/acme/api:1.4',
];

/** How many output lines are visible at each step. */
const PULL_LINES = [1, 2, 3, 5, 7];

function layerView(i: number, step: number): { meta: string; tone: Tone; state: BrickState } {
  if (step === 0) return { meta: '', tone: 'neutral', state: 'ghost' };
  if (step === 1) return { meta: PULL_LAYERS[i].size, tone: 'neutral', state: 'normal' };
  if (i === 0) return { meta: 'Already exists', tone: 'ok', state: step === 2 ? 'active' : 'normal' };
  if (step === 2) return { meta: 'missing', tone: 'neutral', state: 'normal' };
  return { meta: 'Pull complete', tone: 'ok', state: step === 3 ? 'active' : 'normal' };
}

const pullSteps = [
  <>
    Docker turns the name into one HTTPS request: it asks <b>ghcr.io</b> for the <b>manifest</b> of <code>acme/api</code>{' '}
    at tag <code>1.4</code>.
  </>,
  <>
    The manifest is a small JSON file. It lists the image’s <b>layers</b>, each named by the sha256 hash of its contents:
    its digest.
  </>,
  <>
    Docker checks which layers it already has. Another image on this machine shares the same base, so that layer{' '}
    <b>already exists</b> and is skipped.
  </>,
  <>
    Only the two missing layers are downloaded, in parallel. Each is <b>hashed on arrival</b>: if the bytes don’t match
    the digest, the pull fails.
  </>,
  <>
    Docker records the tag locally, pointing at the manifest’s <b>digest</b>. From now on, <code>docker run</code> uses this
    local copy without asking the registry.
  </>,
];

function PullFigure() {
  return (
    <Figure title="What docker pull does" steps={pullSteps}>
      {(step) => {
        const shown = PULL_LINES[step];
        const prev = step === 0 ? 0 : PULL_LINES[step - 1];
        const code = PULL_OUTPUT.map((l, i) => (i < shown ? l : '')).join('\n');
        const highlight = PULL_OUTPUT.map((_, i) => i + 1).filter((n) => n > prev && n <= shown);
        return (
          <div className="mx-auto grid w-full max-w-[820px] gap-6 md:grid-cols-2 md:items-start">
            <Sequence actors={PULL_ACTORS} messages={PULL_MESSAGES} step={PULL_LAST[step]} rowHeight={46} />
            <div className="flex flex-col gap-2">
              <div className={EYEBROW}>Layers listed in the manifest</div>
              {PULL_LAYERS.map((l, i) => {
                const v = layerView(i, step);
                return (
                  <Brick
                    key={l.id}
                    icon={Package}
                    label={step === 0 ? `layer ${i + 1} · unknown yet` : `${l.id} · ${l.what}`}
                    meta={v.meta}
                    tone={v.tone}
                    state={v.state}
                    size="sm"
                  />
                );
              })}
              <div className="mt-2 flex min-h-[30px] items-center">
                {step >= 4 ? (
                  <Chip tone="accent" icon={Tag}>
                    ghcr.io/acme/api:1.4 → sha256:7d4e2f…
                  </Chip>
                ) : (
                  <span className="font-mono text-[11px] text-ink-4">no local tag yet</span>
                )}
              </div>
            </div>
            <div className="md:col-span-2">
              <CodeCard title="bash" lang="bash" code={code} highlight={highlight} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: tags move, digests don't                                  */
/* ------------------------------------------------------------------ */

const BUILDS = [
  { digest: 'sha256:1a2b…', day: 'Monday' },
  { digest: 'sha256:9f3c…', day: 'Tuesday' },
  { digest: 'sha256:4d7e…', day: 'Wednesday' },
  { digest: 'sha256:b05a…', day: 'Thursday' },
  { digest: 'sha256:e81f…', day: 'Friday' },
];

interface Drift {
  /** How many builds have been pushed; `latest` points at the newest. */
  builds: number;
  /** The digest deploys use when pinning is on. */
  pinned: number | null;
  /** Which build each server is running. */
  servers: (number | null)[];
}

const DRIFT_START: Drift = { builds: 1, pinned: null, servers: [0, null] };

function driftNote(s: Drift): React.ReactNode {
  const [a, b] = s.servers;
  if (s.pinned !== null) {
    const p = BUILDS[s.pinned];
    return (
      <>
        Deploys now name <code>{p.digest}</code> instead of <code>latest</code>. Push as many builds as you like: every deploy
        gets exactly the {p.day} build.
      </>
    );
  }
  if (a !== null && b !== null && a !== b) {
    return (
      <>
        Both servers were deployed with <code>api:latest</code>, yet server-1 runs the <b>{BUILDS[a].day}</b> build and
        server-2 the <b>{BUILDS[b].day}</b> build. Same tag, different code.
      </>
    );
  }
  if (a !== null && b !== null) {
    return (
      <>
        Both servers run the {BUILDS[a].day} build. They agree, but only because nobody has pushed since. Push again and
        redeploy one of them.
      </>
    );
  }
  const only = a ?? b;
  if (only === null) return <>Nothing is deployed yet.</>;
  return (
    <>
      server-{a !== null ? 1 : 2} pulled <code>api:latest</code> and got the {BUILDS[only].day} build. It keeps running
      that image until someone pulls again. Push a new build, then deploy server-2.
    </>
  );
}

function DriftLab() {
  const [s, setS] = useState<Drift>(DRIFT_START);
  const latest = s.builds - 1;
  const [a, b] = s.servers;
  const drift = a !== null && b !== null && a !== b;

  const deploy = (i: number) =>
    setS((prev) => {
      const servers = [...prev.servers];
      servers[i] = prev.pinned ?? prev.builds - 1;
      return { ...prev, servers };
    });

  return (
    <Figure
      title="Same tag, different code"
      kind="sim"
      onReset={() => setS(DRIFT_START)}
      controls={
        <Controls>
          <Button
            icon={CloudUpload}
            variant="secondary"
            size="sm"
            disabled={s.builds >= BUILDS.length}
            onClick={() => setS((prev) => ({ ...prev, builds: Math.min(BUILDS.length, prev.builds + 1) }))}
          >
            Push a new build
          </Button>
          <Button icon={Rocket} variant="secondary" size="sm" onClick={() => deploy(0)}>
            Deploy server-1
          </Button>
          <Button icon={Rocket} variant="secondary" size="sm" onClick={() => deploy(1)}>
            Deploy server-2
          </Button>
          <Toggle
            label="Deploy by digest"
            checked={s.pinned !== null}
            onChange={(on) => setS((prev) => ({ ...prev, pinned: on ? prev.builds - 1 : null }))}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid w-full max-w-[760px] gap-6 sm:grid-cols-[1.15fr_1fr] sm:items-center">
        <Group label="ghcr.io/acme/api" icon={Package} tone="info">
          <div className="flex flex-col gap-1.5">
            {BUILDS.slice(0, s.builds)
              .map((build, i) => ({ build, i }))
              .reverse()
              .map(({ build, i }) => {
                const running = s.servers.includes(i);
                const isLatest = i === latest;
                const isPinned = s.pinned === i;
                return (
                  <Brick
                    key={build.digest}
                    label={build.digest}
                    meta={build.day.slice(0, 3)}
                    state={isLatest || isPinned || running ? 'normal' : 'dim'}
                    size="sm"
                  >
                    <span className="ml-auto flex shrink-0 items-center gap-1">
                      {isPinned && (
                        <Chip tone="neutral" icon={Hash}>
                          pinned
                        </Chip>
                      )}
                      {isLatest && (
                        <motion.span layoutId="drift-latest" className="inline-flex">
                          <Chip tone="accent" icon={Tag} solid>
                            latest
                          </Chip>
                        </motion.span>
                      )}
                    </span>
                  </Brick>
                );
              })}
          </div>
        </Group>

        <div className="flex flex-col gap-3">
          {s.servers.map((run, i) => (
            <Node
              key={i}
              icon={Server}
              size="sm"
              label={`server-${i + 1}`}
              sub={run === null ? 'not deployed yet' : `${BUILDS[run].day}’s build · ${BUILDS[run].digest}`}
              tone={drift && run !== null ? 'warn' : 'neutral'}
              active={drift && run !== null}
              dim={run === null}
            />
          ))}
        </div>
      </div>
      <SceneLabel className="min-h-[3.2em]">{driftNote(s)}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Registries() {
  return (
    <>
      <Lead>
        You’ve probably pulled hundreds of images without thinking about it. Each one came from a registry, found by a name
        that is really an address, and checked byte for byte on the way down. Knowing how that works explains how two
        servers can run “the same image” and still behave differently.
      </Lead>

      <h2>An image name is an address</h2>
      <p>
        A{' '}
        <Term def="A server that stores images and hands them out over HTTPS. Docker Hub, GitHub Container Registry and Amazon ECR are registries, and you can run your own.">
          registry
        </Term>{' '}
        stores images in <b>repositories</b>, usually one per application, and each repository holds many versions. A full
        image name says which registry to ask, which repository to look in and which version to fetch. Most names you type
        are short because Docker fills in the rest.
      </p>

      <NameLab />

      <p>
        The rules are mechanical. If the part before the first slash contains a dot or a colon, or is{' '}
        <code>localhost</code>, it’s a registry host; otherwise the image comes from Docker Hub. A tag follows a colon, a
        digest follows an <code>@</code>, and with neither you get <code>latest</code>.
      </p>

      <h2>What happens when you pull</h2>
      <p>
        A pull is a short conversation over HTTPS. Docker never downloads “an image” as one big file: it fetches a small
        list first, then only the pieces it’s missing.
      </p>

      <PullFigure />

      <p>
        That’s why the first pull of a large image is slow and later ones are quick. Layers are stored and shared by
        digest, so every image built on the same base shares those layers, on disk and over the network. And because
        every piece is checked against its hash, a corrupted or tampered download fails instead of running.
      </p>

      <h2>Tags move; digests don’t</h2>
      <p>
        A{' '}
        <Term def="A human-friendly label on one version of an image, such as 1.4 or latest. Whoever can push to the repository can move it to a different image at any time.">
          tag
        </Term>{' '}
        is a pointer, like a branch name in Git. Push a new build with the same tag and the tag moves; nothing stops you. A{' '}
        <Term def="The sha256 hash of an image’s manifest, written sha256:7d4e…. The manifest lists every layer by its own hash, so the digest pins every byte of the image.">
          digest
        </Term>{' '}
        is a hash of the content itself, so it can only ever mean one image. Push a few builds and deploy each server at a
        different moment:
      </p>

      <DriftLab />

      <p>
        Restarting a container doesn’t pull either: it reuses the image already on that machine. That’s how one server
        ends up running last week’s code while every dashboard says both run <code>api:latest</code>. To see which digest
        you actually have, run{' '}
        <code>docker inspect --format '{'{{index .RepoDigests 0}}'}' ghcr.io/acme/api:1.4</code>.
      </p>

      <Warning title="latest doesn’t mean newest">
        <code>latest</code> is just the tag Docker uses when you don’t name one. It points wherever someone last pushed it,
        which may be months old. And <code>docker run</code> only pulls an image that’s missing: an old{' '}
        <code>nginx:latest</code> on your laptop stays old until you run <code>docker pull nginx</code> or start it with{' '}
        <code>docker run --pull always</code>.
      </Warning>

      <h2>Sharing your own image</h2>
      <p>
        To publish an image, give it a name that includes the registry, log in once and push. <code>docker tag</code>{' '}
        doesn’t copy anything: it just adds a second name to the same image.
      </p>

      <CodeBlock
        lang="bash"
        code={`# Log in once. Reading the token from stdin keeps it out of your shell history.
$ echo "$REGISTRY_TOKEN" | docker login ghcr.io -u acme-ci --password-stdin
Login Succeeded

# Give the local image its full name, then push it.
$ docker tag api:dev ghcr.io/acme/api:1.5
$ docker push ghcr.io/acme/api:1.5
The push refers to repository [ghcr.io/acme/api]
5f70bf18a086: Pushed
e3b4c2d1a0f9: Pushed
a2318d6c47ec: Layer already exists
1.5: digest: sha256:9b2e61f0c3d4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0 size: 1157`}
      />

      <p>
        A push is a pull in reverse. Docker asks the registry which layers it already has and uploads only the rest, which
        is why the shared base layer says <i>Layer already exists</i>. The last line is the digest of what you just pushed:
        save it, and you can always get exactly this image back.
      </p>

      <InProduction title="How teams tag and ship images">
        CI builds every commit and tags it with the commit hash, like <code>api:3f9c2ab</code>: a tag nobody ever reuses.
        Release tags such as <code>1.5</code> are added on top, and deployments name the digest or that immutable tag. Some
        registries, Amazon ECR among them, can refuse to overwrite an existing tag. Busy clusters also pull through a mirror
        close to them, so a slow or rate-limited public registry can’t stall a deploy.
      </InProduction>

      <Deeper title="Under the hood: the registry API and multi-platform images">
        <p>
          Registries speak a small HTTP API defined by the OCI Distribution spec. A pull is mostly two requests,{' '}
          <code>GET /v2/&lt;name&gt;/manifests/&lt;tag or digest&gt;</code> and{' '}
          <code>GET /v2/&lt;name&gt;/blobs/&lt;digest&gt;</code>. A push first checks each layer with a <code>HEAD</code>{' '}
          request on its blob, which is how <i>Layer already exists</i> works. For Docker Hub, <code>docker.io</code> is a
          nickname: the API lives at <code>registry-1.docker.io</code>.
        </p>
        <p>
          Many tags point not at one manifest but at an <b>index</b>: a list of manifests, one per platform. Docker picks
          the one that matches your machine, which is how the same <code>node:22</code> gives you an ARM image on an
          Apple-silicon Mac and an x86 image on most servers.
        </p>
        <CodeBlock
          lang="bash"
          code={`$ docker buildx imagetools inspect ghcr.io/acme/api:1.6
Name:      ghcr.io/acme/api:1.6
MediaType: application/vnd.oci.image.index.v1+json
Digest:    sha256:c41d8e2f…

Manifests:
  Name:      ghcr.io/acme/api:1.6@sha256:51c3a8e7…
  MediaType: application/vnd.oci.image.manifest.v1+json
  Platform:  linux/amd64

  Name:      ghcr.io/acme/api:1.6@sha256:d08f2b94…
  MediaType: application/vnd.oci.image.manifest.v1+json
  Platform:  linux/arm64`}
        />
        <p>
          Build for several platforms at once with{' '}
          <code>docker buildx build --platform linux/amd64,linux/arm64 -t ghcr.io/acme/api:1.6 --push .</code> If you
          publish one platform only, a server with a different CPU can’t run the image, often failing with{' '}
          <code>exec format error</code>.
        </p>
      </Deeper>

      <Quiz
        question={
          <>
            Two servers were deployed with <code>ghcr.io/acme/api:latest</code>, one on Monday and one today. CI has pushed
            three new builds since Monday. What are they running?
          </>
        }
        options={[
          'The same code: they use the same tag.',
          'Different code: each runs whatever latest pointed to when it pulled.',
          'Today’s build on both: Docker re-pulls latest whenever a container restarts.',
          'Monday’s build on both: a tag can’t change once it has been pushed.',
        ]}
        answer={1}
        explain="A tag is a movable pointer. Each server turned latest into a digest when it pulled, and keeps running that image until it pulls again; restarts reuse the local copy. Deploy by digest, or by a tag that is never reused, such as the commit hash."
      />

      <Takeaways
        items={[
          <>
            An image name is an address: registry, repository and tag. Leave parts out and Docker fills in{' '}
            <code>docker.io</code>, <code>library/</code> and <code>latest</code>.
          </>,
          <>
            A tag is a movable label; a digest is a hash of the content and always means the same bytes. Deploy by digest
            or by a tag that is never reused.
          </>,
          <>
            Pulls and pushes move only the layers that are missing, each checked against its digest, which is why shared
            base layers make both fast.
          </>,
        ]}
      />
    </>
  );
}
