import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
  QuickCheck,
} from '../../components/LearningBlocks';
import { SiteLayout } from '../../components/SiteLayout';
import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { DockerHeroVisual } from './DockerHeroVisual';
import { LabDockerfileCache } from './LabDockerfileCache';
import { LabLifecycleMachine } from './LabLifecycleMachine';
import { LabMultistageHardening } from './LabMultistageHardening';
import { LabNetworkingTracer } from './LabNetworkingTracer';
import { LabVmVsContainer } from './LabVmVsContainer';
import { LabVolumesPersistence } from './LabVolumesPersistence';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'what-is-a-container',
    number: '01',
    title: 'What Is a Container?',
    difficulty: 'Beginner',
    readTime: '3 min read',
  },
  {
    id: 'images-and-layers',
    number: '02',
    title: 'Images, Layers & Build Caching',
    difficulty: 'Beginner',
    readTime: '4 min read',
  },
  {
    id: 'container-lifecycle',
    number: '03',
    title: 'Container Lifecycle & Core CLI',
    difficulty: 'Beginner',
    readTime: '3 min read',
  },
  {
    id: 'volumes-and-storage',
    number: '04',
    title: 'Volumes, Bind Mounts & Persistence',
    difficulty: 'Intermediate',
    readTime: '3 min read',
  },
  {
    id: 'networking-and-compose',
    number: '05',
    title: 'Docker Networking & Compose',
    difficulty: 'Intermediate',
    readTime: '4 min read',
  },
  {
    id: 'multistage-kernel-hardening',
    number: '06',
    title: 'Multi-Stage Builds, Kernel & Hardening',
    difficulty: 'Advanced',
    readTime: '4 min read',
  },
  {
    id: 'production-operations',
    number: '07',
    title: 'Production Ops: PID 1, Signals & Healthchecks',
    difficulty: 'Advanced',
    readTime: '4 min read',
  },
];

export default function DockerSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.docker}
      chapters={CHAPTERS}
      heroVisual={<DockerHeroVisual />}
      onNavigateSite={onNavigateSite}
    >
      {/* ================================================================= */}
      {/* CHAPTER 01: What Is a Container?                                  */}
      {/* ================================================================= */}
      <ChapterSection
        id="what-is-a-container"
        number="01"
        title="What Is a Container?"
        subtitle="A container is a regular Linux process isolated inside its own private sandbox."
        difficulty="Beginner"
        readTime="3 min read"
      >
        <KeyPoints
          title="Core Ideas"
          points={[
            {
              lead: 'Shared kernel.',
              text: 'Containers share the host Linux kernel instead of booting a heavy guest OS.',
            },
            {
              lead: 'Millisecond startup.',
              text: 'Skipping OS boot lets containers launch in under 50ms with minimal RAM overhead.',
            },
            {
              lead: 'Consistent packaging.',
              text: 'Apps ship with exact runtimes and libraries so code runs identically everywhere.',
            },
            {
              lead: 'Kernel guardrails.',
              text: 'Linux namespaces wall off process views while cgroups cap CPU and memory.',
            },
          ]}
        />

        <LabVmVsContainer />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Zero Guest OS',
              badge: 'Shared Kernel',
              description:
                'Containers talk directly to the host Linux kernel without duplicate OS memory overhead.',
            },
            {
              title: 'Identical Everywhere',
              badge: 'Portability',
              description:
                'Bundled runtimes and libraries eliminate environment drift from laptop to production servers.',
            },
            {
              title: 'VMs + Containers',
              badge: 'Real World',
              description:
                'Cloud hosts run Docker inside Linux VMs to combine hardware isolation with speed.',
            },
          ]}
        />

        <Callout type="analogy" title="Shipping Containers on One Ship">
          Virtual Machines build a separate ship for every app, while containers stack isolated
          units onto one shared engine—the host Linux kernel. On macOS and Windows, Docker Desktop
          quietly runs a single lightweight Linux VM behind the scenes.
        </Callout>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: Images, Layers & Build Caching                        */}
      {/* ================================================================= */}
      <ChapterSection
        id="images-and-layers"
        number="02"
        title="Images, Layers & Build Caching"
        subtitle="Docker images stack read-only filesystem layers that cache builds and deduplicate disk space."
        difficulty="Beginner"
        readTime="4 min read"
      >
        <KeyPoints
          title="How Layers Work"
          points={[
            {
              lead: 'Immutable layers.',
              text: 'Each Dockerfile instruction produces a cached, read-only filesystem layer hashed by SHA-256.',
            },
            {
              lead: 'Thin writable top.',
              text: 'Running containers add one thin writable sheet without altering shared base layers.',
            },
            {
              lead: 'Automatic deduplication.',
              text: 'Ten containers sharing node:20-alpine store that base layer on disk only once.',
            },
            {
              lead: 'Cache invalidation cascade.',
              text: 'Changing any layer forces Docker to rebuild that step and every step below it.',
            },
          ]}
        />

        <LabDockerfileCache />

        <CodeBlock
          tabs={[
            {
              label: 'Dockerfile (Optimized)',
              language: 'dockerfile',
              code: `FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "app.js"]`,
            },
            {
              label: '.dockerignore',
              language: 'text',
              code: `# Keep COPY . . small and protect build cache
node_modules
.git
.env
*.log
dist
coverage`,
            },
          ]}
        />

        <Callout type="tip" title="Order From Stable to Volatile">
          Put rarely changing steps like base images and dependency installs near the top, and copy
          application code last. Everyday code edits will then reuse cached dependencies in
          milliseconds.
        </Callout>

        <DeepDive title="Under the Hood: OverlayFS & Copy-on-Write">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <code className="font-mono text-xs font-bold">lowerdir</code>: Stack of read-only
              image layers shared across every container using that image.
            </li>
            <li>
              <code className="font-mono text-xs font-bold">upperdir</code>: Container-private
              writable layer where new files and runtime edits land.
            </li>
            <li>
              <code className="font-mono text-xs font-bold">merged</code>: Unified root filesystem (
              <code className="font-mono text-xs">/</code>) mounted for the running process.
            </li>
            <li>
              <strong>Copy-on-Write:</strong> Editing a lower file copies it up into{' '}
              <code className="font-mono text-xs">upperdir</code>; deleting it writes a whiteout
              marker leaving the base image untouched.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="In a Node.js Dockerfile, why should you run `COPY package*.json ./` and `RUN npm ci` BEFORE `COPY . .`?"
          options={[
            'Because Docker forbids running `npm ci` after `COPY . .`',
            'So editing your source code (`app.js`) does not invalidate the cached `npm ci` layer',
            'Because `COPY . .` automatically deletes `node_modules`',
            'To make the final image size 10× smaller on disk',
          ]}
          correctIndex={1}
          explanation="Changing any layer invalidates every layer below it. Installing dependencies before copying source code lets code edits reuse the cached `npm ci` layer instantly."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: Container Lifecycle & Core CLI                        */}
      {/* ================================================================= */}
      <ChapterSection
        id="container-lifecycle"
        number="03"
        title="Container Lifecycle & Core CLI"
        subtitle="See how immutable images become live containers and transition cleanly through every state."
        difficulty="Beginner"
        readTime="3 min read"
      >
        <KeyPoints
          title="Lifecycle Essentials"
          points={[
            {
              lead: 'Recipe vs instance.',
              text: 'An image is a static blueprint on disk; a container is a live running instance.',
            },
            {
              lead: 'Graceful shutdown.',
              text: 'docker stop sends SIGTERM first so your app drains requests and exits cleanly.',
            },
            {
              lead: 'Forceful termination.',
              text: 'docker kill sends SIGKILL immediately, ending the process with Exit 137 without cleanup.',
            },
            {
              lead: 'Explicit removal.',
              text: 'Stopped containers keep their writable layer until you remove them with docker rm.',
            },
          ]}
        />

        <LabLifecycleMachine />

        <CodeBlock
          tabs={[
            {
              label: 'Everyday CLI',
              language: 'bash',
              code: `docker build -t my-api:v1 .
docker run -d --name api -p 8080:3000 my-api:v1
docker ps -a
docker stop api
docker rm api`,
            },
            {
              label: 'Debugging & Logs',
              language: 'bash',
              code: `docker logs -f --tail 100 api
docker exec -it api sh
docker stats
docker inspect api`,
            },
            {
              label: 'Cleanup & Disk',
              language: 'bash',
              code: `# Inspect and reclaim unused Docker disk space
docker system df
docker system prune
docker builder prune`,
            },
          ]}
        />

        <DeepDive title="Under the Hood: OCI Spec, dockerd, containerd & runc">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Docker CLI:</strong> Sends REST calls over{' '}
              <code className="font-mono text-xs">/var/run/docker.sock</code> to{' '}
              <code className="font-mono text-xs">dockerd</code>.
            </li>
            <li>
              <strong>dockerd:</strong> Handles high-level builds, images, and networks, delegating
              container execution to <code className="font-mono text-xs">containerd</code>.
            </li>
            <li>
              <strong>containerd:</strong> Pulls layers, mounts rootfs snapshots, and spawns a shim
              so containers survive <code className="font-mono text-xs">dockerd</code> restarts.
            </li>
            <li>
              <strong>runc:</strong> Creates Linux namespaces and cgroups, launches PID 1, and exits
              immediately.
            </li>
            <li>
              <strong>Open OCI standard:</strong> Docker-built images run identically on Kubernetes,
              Podman, Fly.io, and AWS ECS.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Volumes, Bind Mounts & Persistence                    */}
      {/* ================================================================= */}
      <ChapterSection
        id="volumes-and-storage"
        number="04"
        title="Volumes, Bind Mounts & Persistence"
        subtitle="Containers are ephemeral by design—mount external storage to keep databases safe across restarts."
        difficulty="Intermediate"
        readTime="3 min read"
      >
        <KeyPoints
          title="Persistence Fundamentals"
          points={[
            {
              lead: 'Ephemeral writes.',
              text: 'Files written inside a container vanish forever the moment you run docker rm.',
            },
            {
              lead: 'External mounts.',
              text: 'Attach host-managed storage outside OverlayFS so database rows survive container upgrades.',
            },
            {
              lead: 'Right mount type.',
              text: 'Use named volumes in production, bind mounts for local dev, and tmpfs for scratch data.',
            },
          ]}
        />

        <LabVolumesPersistence />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Named Volumes',
              badge: 'Production Default',
              description:
                'Docker-managed storage with fast native I/O—ideal for Postgres, Redis, and user uploads.',
            },
            {
              title: 'Bind Mounts',
              badge: 'Local Dev',
              description:
                'Maps a host folder directly into the container for instant live code reloading.',
            },
            {
              title: 'tmpfs Mounts',
              badge: 'RAM Only',
              description:
                'Stores scratch files strictly in host memory without ever touching physical disk.',
            },
          ]}
        />

        <Callout type="analogy" title="Hotel Whiteboard vs USB Flash Drive">
          A container’s writable layer is a hotel whiteboard wiped clean at checkout. A Docker
          Volume is a USB drive you plug into any replacement room to bring all your data right
          back.
        </Callout>

        <Callout type="warning" title="Watch Out for docker compose down -v">
          Running <code className="font-mono text-xs">docker compose down</code> preserves your
          named volumes safely. Adding <code className="font-mono text-xs">-v</code> permanently
          deletes every named volume—never run it on a database you care about.
        </Callout>

        <QuickCheck
          question="You run PostgreSQL using `docker run -d postgres:16` (with NO `-v` flag), insert 500 rows, then run `docker rm -f` and start a new Postgres container. What happens to your 500 rows?"
          options={[
            'They survive automatically because Postgres saves them inside the Docker image',
            'They are permanently lost because they were written to the deleted container’s writable layer',
            'Docker automatically creates a backup volume named `postgres-backup`',
            'They remain available in `/tmp` on the host machine',
          ]}
          correctIndex={1}
          explanation="Without a mount, writes land in the container’s ephemeral OverlayFS layer and vanish on removal. Always mount `/var/lib/postgresql/data` to a Named Volume."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Docker Networking & Compose                           */}
      {/* ================================================================= */}
      <ChapterSection
        id="networking-and-compose"
        number="05"
        title="Docker Networking & Compose"
        subtitle="Containers discover each other by service name over virtual bridge networks and embedded DNS."
        difficulty="Intermediate"
        readTime="4 min read"
      >
        <KeyPoints
          title="Container Networking Rules"
          points={[
            {
              lead: 'Isolated localhost.',
              text: 'Every container owns a private network namespace, so localhost always points to itself.',
            },
            {
              lead: 'Virtual bridge switch.',
              text: 'Docker wires each container through a veth pair into a software L2 bridge.',
            },
            {
              lead: 'Custom bridge DNS.',
              text: 'User-defined bridges enable embedded DNS (127.0.0.11) so services resolve names like api:3000.',
            },
            {
              lead: 'Declarative stacks.',
              text: 'Docker Compose defines services, private networks, and volumes together in one YAML file.',
            },
          ]}
        />

        <LabNetworkingTracer />

        <Callout type="warning" title="Legacy Default Bridge Lacks Automatic DNS">
          Containers on Docker’s default <code className="font-mono text-xs">bridge</code> (
          <code className="font-mono text-xs">docker0</code>) cannot resolve container names and
          fail with <code className="font-mono text-xs">NXDOMAIN</code>. Always use a custom bridge
          or Docker Compose to get automatic service DNS.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'compose.yaml (Web + API)',
              language: 'yaml',
              code: `services:
  web:
    build: ./web
    ports: ["8080:3000"]
    environment: { API_URL: "http://api:3000" }
  api:
    build: ./api
    environment: { DATABASE_URL: "postgres://app:secret@db:5432/orders" }
    depends_on: { db: { condition: service_healthy } }`,
            },
            {
              label: 'compose.yaml (Private DB)',
              language: 'yaml',
              code: `  db:
    image: postgres:16-alpine
    # No "ports:" — stays unreachable from the public host
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: secret, POSTGRES_DB: orders }
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d orders"]
      interval: 5s
volumes: { pgdata: {} }`,
            },
          ]}
        />

        <QuickCheck
          question="You launch two containers (`web` and `api`) with plain `docker run` without creating a network. Inside `web`, `curl http://api:3000` fails to resolve `api`. Why?"
          options={[
            'Port 3000 is blocked by Linux by default',
            'Containers on the legacy default `bridge` (`docker0`) do not get automatic container-name DNS; you need a custom user-defined bridge network',
            'Docker containers cannot talk to each other over HTTP without TLS',
            'You must publish `-p 3000:3000` on `api` before another container can reach it',
          ]}
          correctIndex={1}
          explanation="Docker’s legacy default `bridge` disables container-name DNS. Attach both containers to a custom bridge (or Docker Compose) so embedded DNS resolves `api:3000` automatically."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: Multi-Stage Builds, Kernel & Hardening                */}
      {/* ================================================================= */}
      <ChapterSection
        id="multistage-kernel-hardening"
        number="06"
        title="Multi-Stage Builds, Kernel & Hardening"
        subtitle="Shrink 1 GB images down to 42 MB and lock down containers with kernel guardrails."
        difficulty="Advanced"
        readTime="4 min read"
      >
        <KeyPoints
          title="Hardening & Internals"
          points={[
            {
              lead: 'No container primitive.',
              text: 'Linux builds containers by combining kernel namespaces for isolation with cgroups for limits.',
            },
            {
              lead: 'Multi-stage builds.',
              text: 'Compile code in a throwaway builder stage and copy only binaries into distroless.',
            },
            {
              lead: 'Drop root privileges.',
              text: 'Run as a non-root user and drop Linux capabilities to shrink attack blast radius.',
            },
            {
              lead: 'Enforce strict caps.',
              text: 'Combine read-only filesystems with cgroup memory and PID limits to stop noisy neighbors.',
            },
          ]}
        />

        <LabMultistageHardening />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Linux Namespaces',
              badge: 'What You See',
              description:
                'Partitions PID, network, mount, hostname, IPC, and user views per container process.',
            },
            {
              title: 'cgroups v2',
              badge: 'What You Use',
              description:
                'Enforces hard ceilings on CPU shares, RAM, disk I/O, and max process counts.',
            },
          ]}
        />

        <DeepDive title="Under the Hood: Inspecting Namespaces & cgroups v2 on Linux">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <code className="font-mono text-xs font-bold">clone() + pivot_root()</code>: Creates
              isolated PID, NET, MNT, and UTS namespaces and roots the container in OverlayFS{' '}
              <code className="font-mono text-xs">merged</code>.
            </li>
            <li>
              <code className="font-mono text-xs font-bold">memory.max</code>: Hard RAM ceiling
              under <code className="font-mono text-xs">/sys/fs/cgroup/</code>; exceeding it fires
              OOMKilled (Exit 137).
            </li>
            <li>
              <code className="font-mono text-xs font-bold">cpu.max</code>: CPU quota per 100ms
              period (e.g., <code className="font-mono text-xs">50000 100000</code> equals 0.5
              vCPU).
            </li>
            <li>
              <code className="font-mono text-xs font-bold">pids.max</code>: Caps process creation
              so fork bombs cannot exhaust host PID tables.
            </li>
            <li>
              <strong>Host visibility:</strong> Running{' '}
              <code className="font-mono text-xs">ps aux</code> on the host still shows the
              container app as a normal Linux PID.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 07: Production Ops: PID 1, Signals & Healthchecks         */}
      {/* ================================================================= */}
      <ChapterSection
        id="production-operations"
        number="07"
        title="Production Ops: PID 1, Signals & Healthchecks"
        subtitle="Four subtle operational rules that separate hobby containers from reliable production services."
        difficulty="Advanced"
        readTime="4 min read"
      >
        <KeyPoints
          title="Production Checklist"
          points={[
            {
              lead: 'Exec form CMD.',
              text: 'Use JSON array syntax so PID 1 receives SIGTERM directly instead of hanging.',
            },
            {
              lead: 'Reap zombie processes.',
              text: 'Enable init: true so tini runs as PID 1 and forwards shutdown signals cleanly.',
            },
            {
              lead: 'Verify real liveness.',
              text: 'Add a HEALTHCHECK hitting /healthz so orchestrators detect and restart deadlocked processes.',
            },
            {
              lead: 'Stream logs out.',
              text: 'Write structured JSON to stdout/stderr with rotation rather than filling OverlayFS disk.',
            },
          ]}
        />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Exec Form CMD',
              badge: 'Graceful Shutdown',
              description:
                'JSON exec form avoids /bin/sh swallowing SIGTERM and causing 10-second SIGKILL deploy hangs.',
            },
            {
              title: 'Zombie Reaping',
              badge: 'init: true',
              description:
                'Tiny tini as PID 1 reaps orphaned child processes and cleanly forwards shutdown signals.',
            },
            {
              title: 'Real Healthchecks',
              badge: 'Liveness',
              description:
                'Active /healthz probes catch wedged apps that still look Up to the runtime.',
            },
            {
              title: 'Stdout Logging',
              badge: 'Observability',
              description:
                'Stream structured logs to stdout with size limits so files never fill host disk.',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'Production Dockerfile',
              language: 'dockerfile',
              code: `FROM node:20-alpine AS builder
COPY package*.json /app/
RUN --mount=type=cache,target=/root/.npm npm --prefix /app ci
COPY . /app
RUN npm --prefix /app run build
FROM gcr.io/distroless/nodejs20-debian12
COPY --from=builder --chown=nonroot:nonroot /app/dist /app/dist
USER nonroot
CMD ["/app/dist/server.js"]`,
            },
            {
              label: 'Hardened compose.yaml',
              language: 'yaml',
              code: `services:
  api:
    image: my-org/api:1.4.2
    init: true
    read_only: true
    tmpfs: ["/tmp:size=64m,noexec,nosuid"]
    cap_drop: ["ALL"]
    deploy: { resources: { limits: { cpus: "0.50", memory: 256M } } }
    healthcheck: { test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1))"] }`,
            },
          ]}
        />

        <Callout type="tip" title="BuildKit Cache Mounts Speed Up CI">
          Using <code className="font-mono text-xs">RUN --mount=type=cache</code> preserves npm
          tarballs across builds even when <code className="font-mono text-xs">package.json</code>{' '}
          changes. The cache never gets baked into your final image layers.
        </Callout>

        <DeepDive title="Decoding Container Exit Codes During an Incident">
          <ul className="list-disc pl-5 space-y-2 text-sm">
            <li>
              <code className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                Exit 0
              </code>{' '}
              — Clean shutdown after graceful <code className="font-mono text-xs">SIGTERM</code> or
              completed batch job.
            </li>
            <li>
              <code className="font-mono font-bold text-amber-600 dark:text-amber-400">Exit 1</code>{' '}
              — Application error or bad config; check{' '}
              <code className="font-mono text-xs">docker logs</code>.
            </li>
            <li>
              <code className="font-mono font-bold text-rose-600 dark:text-rose-400">
                Exit 126 / 127
              </code>{' '}
              — Entrypoint not executable (126) or command missing from{' '}
              <code className="font-mono text-xs">$PATH</code> (127).
            </li>
            <li>
              <code className="font-mono font-bold text-rose-600 dark:text-rose-400">Exit 137</code>{' '}
              — Killed by <code className="font-mono text-xs">SIGKILL</code> (128 + 9): cgroup{' '}
              <strong>OOMKilled</strong> or ignored <code className="font-mono text-xs">SIGTERM</code>{' '}
              timeout.
            </li>
            <li>
              <code className="font-mono font-bold text-sky-600 dark:text-sky-400">Exit 143</code> —
              Terminated by uncaught <code className="font-mono text-xs">SIGTERM</code> (128 + 15).
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="During deploys, your container always hangs for 10 seconds on `docker stop` and then exits with `Exit 137`, dropping active user requests. Which fix solves this root cause?"
          options={[
            'Increase the container’s `--memory` limit to 4 GB',
            'Switch from shell form (`CMD node server.js`) to exec form (`CMD ["node", "server.js"]`) and handle `SIGTERM` in your app',
            'Switch from Alpine to Debian base image',
            'Mount `/tmp` as a Named Volume',
          ]}
          correctIndex={1}
          explanation="Shell form runs `/bin/sh -c` as PID 1, which does not forward `SIGTERM` to your app before Docker fires `SIGKILL` (Exit 137). Exec form delivers `SIGTERM` directly for graceful connection drains."
        />

        <Callout type="takeaway" title="You’ve Unpacked Docker — What’s Next?">
          You now hold the full container mental model—from OverlayFS layers and virtual bridges to
          cgroups v2 and PID 1 shutdowns. Jump to{' '}
          <strong className="text-slate-900 dark:text-white">UnpackKubernetes</strong> to
          orchestrate fleets, or{' '}
          <strong className="text-slate-900 dark:text-white">UnpackLinux</strong> to inspect kernel
          syscalls.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
