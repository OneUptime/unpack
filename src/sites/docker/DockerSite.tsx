import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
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
    title: 'What Is a Container? (And Why VMs Feel Heavy)',
    difficulty: 'Beginner',
    readTime: '5 min read',
  },
  {
    id: 'images-and-layers',
    number: '02',
    title: 'Images, UnionFS Layers & Dockerfile Caching',
    difficulty: 'Beginner',
    readTime: '6 min read',
  },
  {
    id: 'container-lifecycle',
    number: '03',
    title: 'The Container Lifecycle & Essential CLI',
    difficulty: 'Beginner',
    readTime: '5 min read',
  },
  {
    id: 'volumes-and-storage',
    number: '04',
    title: 'Volumes, Bind Mounts & Data Persistence',
    difficulty: 'Intermediate',
    readTime: '5 min read',
  },
  {
    id: 'networking-and-compose',
    number: '05',
    title: 'Docker Networking & Multi-Container Compose',
    difficulty: 'Intermediate',
    readTime: '6 min read',
  },
  {
    id: 'multistage-kernel-hardening',
    number: '06',
    title: 'Multi-Stage Builds, Kernel Internals & Hardening',
    difficulty: 'Advanced',
    readTime: '7 min read',
  },
  {
    id: 'production-operations',
    number: '07',
    title: 'Shipping to Production: PID 1, Signals & Healthchecks',
    difficulty: 'Advanced',
    readTime: '5 min read',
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
        title="What Is a Container? (And Why VMs Feel Heavy)"
        subtitle="Forget buzzwords: a container is just a regular Linux process wearing noise-canceling headphones and sitting in its own private cubicle."
        difficulty="Beginner"
        readTime="5 min read"
      >
        <p>
          Before containers, shipping software felt fragile. An app worked on your laptop with
          Node.js 20 and OpenSSL 3, then crashed in production where the server had Node.js 18 and
          different system libraries. Teams solved this with{' '}
          <strong className="text-slate-900 dark:text-white">Virtual Machines (VMs)</strong>: bundle
          your app together with an entire operating system and run it on a Hypervisor.
        </p>

        <p>
          VMs provide rock-solid isolation, but they come with a steep tax. Every single VM boots
          its own complete Guest OS kernel, background services, and virtual hardware drivers —
          easily burning <strong className="text-slate-900 dark:text-white">1+ GB of RAM</strong>{' '}
          and <strong className="text-slate-900 dark:text-white">15–30 seconds</strong> just to run
          a tiny 20 MB microservice.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Shipping Containers vs Apartment Buildings">
          Running 3 apps in Virtual Machines is like constructing{' '}
          <strong>3 separate apartment buildings</strong> — each with its own concrete foundation,
          plumbing, heating, and roof — just so 3 people can sit at desks.
          <br />
          Running 3 apps in <strong>Docker Containers</strong> is like 3 standardized shipping
          containers stacked on one cargo ship (or 3 private apartments sharing one building’s
          foundation and electrical grid). Each app gets its own walls, door lock, and exact
          furniture (code + libraries), while sharing the ship’s single engine (the{' '}
          <strong>Host Linux Kernel</strong>).
        </Callout>

        <p>
          Because Docker containers do <em>not</em> boot a guest operating system, starting a
          container is as fast as launching a normal process on Linux — typically{' '}
          <strong className="text-slate-900 dark:text-white">under 50 milliseconds</strong>. Try
          racing a traditional VM against 3 Docker containers below and click any layer to inspect
          its exact job.
        </p>

        <LabVmVsContainer />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Zero Guest OS Bloat',
              badge: 'Shared Kernel',
              description:
                'Containers talk directly to the host Linux kernel. You pay zero RAM or boot-time overhead for duplicate OS kernels.',
            },
            {
              title: 'Identical Everywhere',
              badge: 'Portability',
              description:
                'Because your runtime, binaries, and system libraries travel inside the image, "works on my machine" becomes "works on every machine."',
            },
            {
              title: 'VMs Still Matter!',
              badge: 'Real World',
              description:
                'In the cloud, Docker usually runs INSIDE Linux VMs (like AWS EC2) — combining VM hardware boundaries between tenants with container speed for your apps.',
            },
          ]}
        />

        <Callout type="takeaway" title="Key Mental Model">
          A container is <strong>NOT</strong> a mini Virtual Machine. On Linux, a container is a
          normal host process whose view of the world (files, network, PIDs) is walled off by{' '}
          <strong>Linux Namespaces</strong> and whose resource appetite (CPU, RAM) is capped by{' '}
          <strong>cgroups</strong>. (On macOS and Windows, Docker Desktop quietly runs a single
          lightweight Linux VM behind the scenes to provide that shared Linux kernel.)
        </Callout>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: Images, UnionFS Layers & Dockerfile Caching           */}
      {/* ================================================================= */}
      <ChapterSection
        id="images-and-layers"
        number="02"
        title="Images, UnionFS Layers & Dockerfile Caching"
        subtitle="Docker images aren’t giant monolithic blobs — they are stacks of read-only transparent sheets merged into one filesystem."
        difficulty="Beginner"
        readTime="6 min read"
      >
        <p>
          Every container starts from a{' '}
          <strong className="text-slate-900 dark:text-white">Docker Image</strong> — an immutable,
          packaged blueprint built from instructions in a text file called a{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            Dockerfile
          </code>
          . Each instruction (<code className="font-mono text-xs">FROM</code>,{' '}
          <code className="font-mono text-xs">COPY</code>,{' '}
          <code className="font-mono text-xs">RUN</code>) produces a new{' '}
          <strong className="text-slate-900 dark:text-white">read-only filesystem layer</strong>{' '}
          identified by a cryptographic SHA-256 hash.
        </p>

        <Callout type="analogy" title="Tracing Paper Sheets (UnionFS / OverlayFS)">
          Imagine stacking clear sheets of tracing paper on top of each other. The bottom sheet has
          Linux (<code className="font-mono text-xs">FROM node:20-alpine</code>). The next sheet
          adds <code className="font-mono text-xs">node_modules</code>. The top sheet adds your{' '}
          <code className="font-mono text-xs">app.js</code>. When you look straight down through
          the stack, you see one unified picture — a complete Linux filesystem!
          <br />
          When you start a container from that image, Docker places one{' '}
          <strong>thin writable sheet</strong> on top so your running app can create temporary
          files without ever modifying the shared read-only layers underneath.
        </Callout>

        <p>
          This layered design gives Docker two superpowers:{' '}
          <strong className="text-slate-900 dark:text-white">1) Instant deduplication</strong> (if
          10 containers share <code className="font-mono text-xs">node:20-alpine</code>, that base
          layer is stored on disk only <em>once</em>), and{' '}
          <strong className="text-slate-900 dark:text-white">2) Blazing-fast build caching</strong>.
          However, there is one golden rule every engineer must memorize:
        </p>

        <p className="rounded-xl border-l-4 border-sky-500 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200">
          <strong>The Cache Invalidation Cascade Rule:</strong> As soon as ANY Dockerfile layer
          changes, Docker must rebuild that layer <em>and every single layer stacked after it</em>.
          Always put rarely changing steps (OS packages, <code className="font-mono">package.json</code>)
          earlier, and frequently changing steps (your app source code) last!
        </p>

        <LabDockerfileCache />

        <CodeBlock
          tabs={[
            {
              label: 'Dockerfile (Optimized)',
              language: 'dockerfile',
              code: `# 1. Base runtime (rarely changes -> cached!)
FROM node:20-alpine

WORKDIR /app

# 2. Copy ONLY dependency manifests first
COPY package.json package-lock.json ./

# 3. Install dependencies (cached whenever app code changes!)
RUN npm ci --omit=dev

# 4. Copy frequently changing application source LAST
COPY . .

EXPOSE 3000
CMD ["node", "app.js"]`,
            },
            {
              label: '.dockerignore',
              language: 'text',
              code: `# Always exclude local junk so COPY . . stays tiny & never busts cache!
node_modules
.git
.env
*.log
dist
coverage`,
            },
          ]}
        />

        <DeepDive title="Under the Hood: OverlayFS lowerdir, upperdir, merged & Copy-on-Write">
          <p>
            On modern Linux hosts, Docker uses the <strong>overlay2</strong> storage driver built
            on the Linux kernel’s <strong>OverlayFS</strong>. Every running container mounts three
            directories into one unified view:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <code className="font-mono text-xs font-bold">lowerdir</code>: The stack of read-only
              image layers (can be dozens deep, shared across every container using that image).
            </li>
            <li>
              <code className="font-mono text-xs font-bold">upperdir</code>: The container’s
              private, thin read-write directory. New files are created here.
            </li>
            <li>
              <code className="font-mono text-xs font-bold">merged</code>: The unified mount point
              the container actually sees as <code className="font-mono text-xs">/</code>.
            </li>
          </ul>
          <p>
            What happens if a container edits a file that lives in a read-only{' '}
            <code className="font-mono text-xs">lowerdir</code> (like{' '}
            <code className="font-mono text-xs">/etc/nginx/nginx.conf</code>)? Linux triggers{' '}
            <strong>Copy-on-Write (copy-up)</strong>: it copies that file up into the container’s{' '}
            <code className="font-mono text-xs">upperdir</code> and applies the edit there. If the
            container deletes a file from <code className="font-mono text-xs">lowerdir</code>,
            OverlayFS places a special <em>whiteout</em> marker in{' '}
            <code className="font-mono text-xs">upperdir</code> hiding it — leaving the original
            image layer untouched!
          </p>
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
          explanation="Whenever a layer changes, Docker invalidates every layer below it in the Dockerfile. Putting `package*.json` + `npm ci` BEFORE `COPY . .` ensures everyday edits to `app.js` reuse the cached dependency layer in 0.0s!"
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: The Container Lifecycle & Essential CLI               */}
      {/* ================================================================= */}
      <ChapterSection
        id="container-lifecycle"
        number="03"
        title="The Container Lifecycle & Essential CLI"
        subtitle="Master the exact difference between an Image (the recipe) and a Container (the living dish), plus every state transition in between."
        difficulty="Beginner"
        readTime="5 min read"
      >
        <p>
          Beginners often mix up <strong className="text-slate-900 dark:text-white">Images</strong>{' '}
          and <strong className="text-slate-900 dark:text-white">Containers</strong>. Think of an{' '}
          <strong>Image</strong> as a class definition (or a baking recipe) sitting quietly on
          disk. A <strong>Container</strong> is a running instance of that class — you can spawn
          100 independent containers from the exact same image, each with its own memory, IP
          address, and thin writable filesystem layer.
        </p>

        <p>
          Even better: a container doesn’t simply jump from "on" to "gone." It moves through a
          clean, predictable state machine. Understanding the gap between{' '}
          <code className="font-mono text-xs">docker stop</code> (graceful{' '}
          <code className="font-mono text-xs">SIGTERM</code> → Exit 0),{' '}
          <code className="font-mono text-xs">docker kill</code> (immediate{' '}
          <code className="font-mono text-xs">SIGKILL</code> → Exit 137), and{' '}
          <code className="font-mono text-xs">docker rm</code> (actually deleting the writable
          layer) saves hours of debugging in production.
        </p>

        <LabLifecycleMachine />

        <CodeBlock
          tabs={[
            {
              label: 'Everyday CLI',
              language: 'bash',
              code: `# Build an image tagged "my-api:v1" from the current folder
docker build -t my-api:v1 .

# Run in background (-d), map host port 8080 -> container 3000, auto-remove on exit (--rm)
docker run -d --name api -p 8080:3000 my-api:v1

# List running containers (add -a to include stopped/exited ones!)
docker ps
docker ps -a

# Gracefully stop (SIGTERM), then permanently remove
docker stop api
docker rm api`,
            },
            {
              label: 'Debugging & Logs',
              language: 'bash',
              code: `# Stream live stdout/stderr logs with timestamps
docker logs -f --tail 100 api

# Open an interactive shell inside a running container
docker exec -it api sh

# Live CPU, memory, and network I/O monitor (like top for containers)
docker stats

# Inspect full JSON config: IP address, mounts, env vars, exit code, OOMKilled flag
docker inspect api`,
            },
            {
              label: 'Cleanup & Disk',
              language: 'bash',
              code: `# See how much disk space images, containers, volumes, and build cache consume
docker system df

# Safely remove stopped containers, unused networks, and dangling images
docker system prune

# Clear unused BuildKit build cache
docker builder prune`,
            },
          ]}
        />

        <DeepDive title="Under the Hood: OCI Spec, dockerd, containerd & runc">
          <p>
            When you type <code className="font-mono text-xs">docker run nginx</code>, the Docker
            CLI does not create containers directly — it talks to a clean, modular stack standardized
            by the <strong>Open Container Initiative (OCI)</strong>:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              <strong>Docker CLI</strong> sends an HTTP REST request over{' '}
              <code className="font-mono text-xs">/var/run/docker.sock</code> to{' '}
              <code className="font-mono text-xs">dockerd</code>.
            </li>
            <li>
              <strong>dockerd</strong> handles high-level UX (images, builds, networks, volumes)
              and delegates container execution via gRPC to{' '}
              <code className="font-mono text-xs">containerd</code>.
            </li>
            <li>
              <strong>containerd</strong> pulls image layers, unpacks the rootfs snapshot, and
              launches a lightweight per-container shim (
              <code className="font-mono text-xs">containerd-shim-runc-v2</code>) so containers
              keep running even if <code className="font-mono text-xs">dockerd</code> restarts!
            </li>
            <li>
              <strong>runc</strong> (the low-level OCI runtime) asks the Linux kernel to create
              namespaces &amp; cgroups, execs your app as PID 1, and then exits immediately.
            </li>
          </ol>
          <p>
            Because this stack follows the open OCI standard, an image you build with Docker runs
            seamlessly in Kubernetes (via <code className="font-mono text-xs">containerd</code> or{' '}
            <code className="font-mono text-xs">CRI-O</code>), Podman, Fly.io, and AWS ECS.
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Volumes, Bind Mounts & Data Persistence               */}
      {/* ================================================================= */}
      <ChapterSection
        id="volumes-and-storage"
        number="04"
        title="Volumes, Bind Mounts & Data Persistence"
        subtitle="Containers are ephemeral by design. Learn where files really live — and how to keep your databases safe across upgrades and crashes."
        difficulty="Intermediate"
        readTime="5 min read"
      >
        <p>
          One of the nastiest surprises for Docker newcomers happens right after running a database
          container: everything works all afternoon, you recreate the container to upgrade Postgres
          from 16.1 to 16.2, and suddenly{' '}
          <strong className="text-slate-900 dark:text-white">every single row is gone</strong>.
        </p>

        <p>
          Why? Because by default, every file created inside a container is written into that
          container’s thin OverlayFS writable layer. The moment you run{' '}
          <code className="font-mono text-xs">docker rm</code>, that writable layer is wiped out
          along with the container. To persist data safely, you mount storage from{' '}
          <strong className="text-slate-900 dark:text-white">outside the container</strong>.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Hotel Room vs USB Flash Drive">
          A container’s writable layer is like scribbling notes on a{' '}
          <strong>hotel room whiteboard</strong>. When you check out and a fresh guest checks in,
          housekeeping wipes the board clean.
          <br />
          A <strong>Docker Volume</strong> is like plugging in an external{' '}
          <strong>USB flash drive</strong>. Even if you destroy the hotel room and rebuild it,
          plugging the same drive into the new room brings all your files right back!
        </Callout>

        <LabVolumesPersistence />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Named Volumes',
              badge: 'Production Default',
              description:
                'Managed by Docker (`docker volume create pgdata`). Fast native Linux I/O, portable across hosts, ideal for Postgres, Redis, and uploads.',
            },
            {
              title: 'Bind Mounts',
              badge: 'Local Dev King',
              description:
                'Maps an explicit host folder (`-v ./src:/app/src`) into the container. Edit code in VS Code and watch your container hot-reload instantly.',
            },
            {
              title: 'tmpfs Mounts',
              badge: 'RAM Only',
              description:
                'Stored strictly in host RAM (`--tmpfs /tmp`), never touches disk. Perfect for temporary secrets, scratch files, and `--read-only` containers.',
            },
          ]}
        />

        <Callout type="warning" title="Watch Out for `docker compose down -v`">
          Running <code className="font-mono text-xs">docker compose down</code> stops and removes
          containers while keeping your Named Volumes intact. Adding the{' '}
          <code className="font-mono text-xs">-v</code> flag explicitly{' '}
          <strong>deletes all named volumes</strong> — never run{' '}
          <code className="font-mono text-xs">down -v</code> on a database you care about!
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
          explanation="Without a Named Volume or Bind Mount, writes go to the container’s ephemeral OverlayFS upperdir, which is destroyed when the container is removed. Always mount `/var/lib/postgresql/data` to a Named Volume!"
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Docker Networking & Multi-Container Compose           */}
      {/* ================================================================= */}
      <ChapterSection
        id="networking-and-compose"
        number="05"
        title="Docker Networking & Multi-Container Compose"
        subtitle="How containers find each other by name, why `localhost` inside a container trips everyone up, and how virtual bridges route packets."
        difficulty="Intermediate"
        readTime="6 min read"
      >
        <p>
          Real applications rarely consist of one lonely container — you typically have a frontend{' '}
          <code className="font-mono text-xs">web</code> app, a backend{' '}
          <code className="font-mono text-xs">api</code>, a{' '}
          <code className="font-mono text-xs">redis</code> cache, and a{' '}
          <code className="font-mono text-xs">db</code>. Because every container gets its own
          isolated Linux Network Namespace, <code className="font-mono text-xs">localhost</code>{' '}
          inside <code className="font-mono text-xs">web</code> points to{' '}
          <em>
            <code className="font-mono text-xs">web</code> itself
          </em>{' '}
          — NOT to your laptop and NOT to <code className="font-mono text-xs">api</code>!
        </p>

        <p>
          Instead, Docker wires each container’s virtual network card (
          <code className="font-mono text-xs">eth0</code>) to a host-side partner (a{' '}
          <strong className="text-slate-900 dark:text-white">veth pair</strong>) plugged into a
          software L2 switch called a{' '}
          <strong className="text-slate-900 dark:text-white">Bridge Network</strong>. And here is
          one of the most important gotchas in Docker:
        </p>

        <Callout type="warning" title="Default Bridge vs Custom Bridge (The DNS Surprise!)">
          If you attach containers to Docker’s legacy default{' '}
          <code className="font-mono text-xs">bridge</code> (<code className="font-mono text-xs">docker0</code>),{' '}
          <strong>automatic container-name DNS is disabled</strong> —{' '}
          <code className="font-mono text-xs">http://api:3000</code> will fail with{' '}
          <code className="font-mono text-xs">NXDOMAIN</code>!
          <br />
          Always create a <strong>user-defined Custom Bridge</strong> (
          <code className="font-mono text-xs">docker network create app-net</code>) — or use{' '}
          <strong>Docker Compose</strong>, which creates a private custom bridge with embedded
          DNS (<code className="font-mono text-xs">127.0.0.11</code>) automatically!
        </Callout>

        <LabNetworkingTracer />

        <p>
          Managing multi-container stacks, custom bridge networks, volumes, and healthcheck
          dependencies via raw <code className="font-mono text-xs">docker run</code> commands gets
          tedious fast. That’s why virtually every team uses{' '}
          <strong className="text-slate-900 dark:text-white">Docker Compose</strong> (
          <code className="font-mono text-xs">compose.yaml</code>) to declare the entire stack in
          one version-controlled file and boot everything with{' '}
          <code className="font-mono text-xs">docker compose up -d</code>:
        </p>

        <CodeBlock
          filename="compose.yaml"
          language="yaml"
          code={`services:
  web:
    build: ./web
    ports:
      - "8080:3000"          # Publish ONLY web to the host machine
    environment:
      API_URL: "http://api:3000"  # Resolves automatically via Docker embedded DNS!
    depends_on:
      - api
    networks:
      - app-net

  api:
    build: ./api
    environment:
      DATABASE_URL: "postgres://app:secret@db:5432/orders"
    depends_on:
      db:
        condition: service_healthy
    networks:
      - app-net

  db:
    image: postgres:16-alpine
    # Notice: NO "ports:" section! DB stays unreachable from the public host.
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: orders
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d orders"]
      interval: 5s
      timeout: 3s
      retries: 5
    networks:
      - app-net

volumes:
  pgdata:

networks:
  app-net:
    driver: bridge`}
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
          explanation="Docker’s default `bridge` network intentionally omits embedded container-name DNS for legacy backwards compatibility. Attaching both containers to a custom bridge (or running via Docker Compose) enables embedded DNS at `127.0.0.11` so `http://api:3000` works automatically — without even needing `-p`!"
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: Multi-Stage Builds, Kernel Internals & Hardening      */}
      {/* ================================================================= */}
      <ChapterSection
        id="multistage-kernel-hardening"
        number="06"
        title="Multi-Stage Builds, Kernel Internals & Hardening"
        subtitle="Peer straight into Linux Namespaces & cgroups v2, shrink bloated 1 GB images down to 42 MB, and lock down containers against attacks and memory leaks."
        difficulty="Advanced"
        readTime="7 min read"
      >
        <p>
          Now let’s lift the hood completely. There is actually{' '}
          <strong className="text-slate-900 dark:text-white">
            no such thing as a “container” primitive in the Linux kernel
          </strong>
          ! Instead, Docker composes two rock-solid Linux kernel features every time a container
          starts:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Linux Namespaces (What You Can See)',
              badge: 'The Illusion',
              description:
                'Partitions global kernel resources so the process believes it owns the entire machine: PID (its own process tree starting at PID 1), NET (its own IP & ports), MNT (its own root filesystem), UTS (its own hostname), IPC (isolated shared memory), and USER (UID remapping).',
            },
            {
              title: 'cgroups v2 (What You Can Use)',
              badge: 'The Guardrails',
              description:
                'Control Groups enforce strict hardware ceilings on CPU shares, RAM (`--memory`), disk I/O, and max PIDs (`--pids-limit`). Without cgroups, one leaky container can starve the host kernel and crash every neighbor on the server!',
            },
          ]}
        />

        <p>
          Beyond kernel isolation, production containers need two more layers of craftsmanship:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-slate-900 dark:text-white">Multi-Stage Builds:</strong> Your
            build step needs compilers (<code className="font-mono text-xs">tsc</code>,{' '}
            <code className="font-mono text-xs">gcc</code>, <code className="font-mono text-xs">go build</code>)
            and devDependencies — your production server does <em>not</em>. Multi-stage Dockerfiles
            compile inside a throwaway <code className="font-mono text-xs">AS builder</code> stage
            and copy ONLY the tiny artifact into a razor-thin{' '}
            <code className="font-mono text-xs">distroless</code> or{' '}
            <code className="font-mono text-xs">scratch</code> runtime image.
          </li>
          <li>
            <strong className="text-slate-900 dark:text-white">Defense-in-Depth Hardening:</strong>{' '}
            By default, processes inside Docker run as <code className="font-mono text-xs">root</code>{' '}
            (UID 0) with a writable filesystem and unlimited RAM. Flipping just four production
            switches (<code className="font-mono text-xs">USER nonroot</code>,{' '}
            <code className="font-mono text-xs">--read-only</code>,{' '}
            <code className="font-mono text-xs">--cap-drop=ALL</code>,{' '}
            <code className="font-mono text-xs">--memory</code>) neutralizes entire classes of
            exploits and noisy-neighbor outages!
          </li>
        </ul>

        <LabMultistageHardening />

        <DeepDive title="Under the Hood: Inspecting Real Namespaces & cgroups v2 on Linux">
          <p>
            When <code className="font-mono text-xs">runc</code> launches a container, it invokes
            the Linux <code className="font-mono text-xs">clone()</code> system call with flags like{' '}
            <code className="font-mono text-xs">CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS | CLONE_NEWUTS</code>,
            followed by <code className="font-mono text-xs">pivot_root()</code> to lock the
            container inside its OverlayFS <code className="font-mono text-xs">merged</code>{' '}
            directory.
          </p>
          <p>
            You can literally see a container’s cgroup v2 ceilings on any Linux host by reading
            virtual kernel files under{' '}
            <code className="font-mono text-xs">/sys/fs/cgroup/system.slice/docker-&lt;id&gt;.scope/</code>:
          </p>
          <ul className="list-disc pl-5 space-y-1 font-mono text-xs">
            <li>
              <strong>memory.max</strong> → hard RAM ceiling (e.g., 268435456 bytes for 256m; hitting it fires OOMKilled / Exit 137)
            </li>
            <li>
              <strong>cpu.max</strong> → CPU quota per 100ms period (e.g., `50000 100000` = 0.5 vCPU)
            </li>
            <li>
              <strong>pids.max</strong> → blocks fork bombs before they exhaust host PID tables
            </li>
          </ul>
          <p>
            And if you run <code className="font-mono text-xs">ps aux</code> on the{' '}
            <em>host machine</em>, you’ll still see the container’s app running as a normal Linux
            process (say, host PID 28419) — even though inside its PID namespace, the app thinks it
            is PID 1!
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 07: Shipping to Production                                */}
      {/* ================================================================= */}
      <ChapterSection
        id="production-operations"
        number="07"
        title="Shipping to Production: PID 1, Signals & Healthchecks"
        subtitle="The subtle operational details that separate a hobby container from a battle-tested production service."
        difficulty="Advanced"
        readTime="5 min read"
      >
        <p>
          You’ve shrunk your image to 42 MB, added a non-root user, and configured cgroup memory
          limits. Before you ship to production, there are four subtle behaviors that catch even
          experienced teams off guard during deployments and incidents:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. Exec Form CMD & PID 1 Signals',
              badge: 'Graceful Shutdown',
              description:
                'Always use JSON exec form (`CMD ["node", "server.js"]`) instead of shell form (`CMD node server.js`). Shell form wraps your app in `/bin/sh -c`, which swallows `SIGTERM` — causing 10-second hangs and abrupt `SIGKILL` (Exit 137) on every deploy!',
            },
            {
              title: '2. Zombie Reaping (`init: true`)',
              badge: 'PID 1 Hygiene',
              description:
                'Linux PID 1 is responsible for reaping orphaned child processes. Most app runtimes (Node, Python) don’t do this. Pass `--init` (or `init: true` in Compose) to run tiny `tini` as PID 1 so signals forward cleanly and zombies never leak.',
            },
            {
              title: '3. Real `HEALTHCHECK` Probes',
              badge: 'Liveness',
              description:
                'A container showing "Up 3 hours" only proves PID 1 hasn’t exited — your app could be deadlocked! Define a `HEALTHCHECK` hitting `/healthz` so orchestrators automatically restart or stop routing traffic to wedged containers.',
            },
            {
              title: '4. Log to `stdout` / `stderr` Only',
              badge: 'Observability',
              description:
                'Never write rotating log files inside the container’s OverlayFS writable layer (they’ll silently fill host disk!). Emit structured JSON logs to `stdout`/`stderr` and configure log rotation (`max-size: "20m"`) or ship via OpenTelemetry.',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'Production Dockerfile',
              language: 'dockerfile',
              code: `# syntax=docker/dockerfile:1
# --- Stage 1: Build with BuildKit cache mount ---
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .
RUN npm run build && npm prune --omit=dev

# --- Stage 2: Minimal Hardened Production Runtime ---
FROM gcr.io/distroless/nodejs20-debian12
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder --chown=nonroot:nonroot /app/dist ./dist
COPY --from=builder --chown=nonroot:nonroot /app/node_modules ./node_modules

USER nonroot
EXPOSE 3000

# Exec form ensures PID 1 receives SIGTERM directly for zero-downtime drains!
CMD ["dist/server.js"]`,
            },
            {
              label: 'Hardened compose.yaml',
              language: 'yaml',
              code: `services:
  api:
    image: my-org/api:1.4.2          # Pin immutable version tags (never :latest!)
    init: true                       # Runs tini as PID 1 for clean signal/zombie handling
    read_only: true                  # Immutable root filesystem
    tmpfs:
      - /tmp:size=64m,noexec,nosuid  # RAM-backed scratch space
    cap_drop:
      - ALL                          # Zero Linux kernel capabilities
    security_opt:
      - no-new-privileges:true
    deploy:
      resources:
        limits:
          cpus: "0.50"               # cgroup v2 CPU cap
          memory: 256M               # cgroup v2 RAM cap (prevents noisy neighbor)
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1))"]
      interval: 15s
      timeout: 3s
      retries: 3
    logging:
      driver: json-file
      options:
        max-size: "20m"
        max-file: "3"
    restart: unless-stopped`,
            },
          ]}
        />

        <Callout type="tip" title="BuildKit Cache Mounts: Even Faster CI">
          Notice <code className="font-mono text-xs">RUN --mount=type=cache,target=/root/.npm npm ci</code>{' '}
          in the Dockerfile above! Even when <code className="font-mono text-xs">package.json</code>{' '}
          changes and invalidates the layer, BuildKit keeps npm’s downloaded package tarball cache
          across builds without ever baking that cache into your final image layers.
        </Callout>

        <DeepDive title="Decoding Container Exit Codes During an Incident">
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>
              <code className="font-mono font-bold text-emerald-600 dark:text-emerald-400">Exit 0</code> — Clean, intentional shutdown (graceful{' '}
              <code className="font-mono text-xs">SIGTERM</code> handled or batch job finished).
            </li>
            <li>
              <code className="font-mono font-bold text-amber-600 dark:text-amber-400">Exit 1</code> — Application error (unhandled exception, invalid config, missing env var). Check{' '}
              <code className="font-mono text-xs">docker logs</code>!
            </li>
            <li>
              <code className="font-mono font-bold text-rose-600 dark:text-rose-400">Exit 126 / 127</code> — Entrypoint binary not executable (126) or command not found in{' '}
              <code className="font-mono text-xs">$PATH</code> (127).
            </li>
            <li>
              <code className="font-mono font-bold text-rose-600 dark:text-rose-400">Exit 137</code> — Killed by{' '}
              <code className="font-mono text-xs">SIGKILL</code> (128 + 9). Either your container hit its{' '}
              <strong>cgroup memory limit (OOMKilled)</strong> — verify with{' '}
              <code className="font-mono text-xs">docker inspect --format=&apos;{'{{.State.OOMKilled}}'}&apos;</code>{' '}
              — or it ignored <code className="font-mono text-xs">SIGTERM</code> for 10 seconds during{' '}
              <code className="font-mono text-xs">docker stop</code>!
            </li>
            <li>
              <code className="font-mono font-bold text-sky-600 dark:text-sky-400">Exit 143</code> — Process terminated by{' '}
              <code className="font-mono text-xs">SIGTERM</code> (128 + 15) without catching it to return 0.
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
          explanation="Shell form runs `/bin/sh -c 'node server.js'` as PID 1, and `/bin/sh` does NOT forward `SIGTERM` to child processes. After 10 seconds Docker gives up and sends `SIGKILL` (Exit 137). Using JSON exec form (plus `init: true` if needed) delivers `SIGTERM` directly so your server can drain connections gracefully!"
        />

        <Callout type="takeaway" title="You’ve Unpacked Docker — What’s Next?">
          You now have the complete mental model of containers — from OverlayFS layers and virtual
          bridge networks all the way down to Linux Namespaces, cgroups v2, multi-stage Distroless
          builds, and graceful PID 1 shutdowns. Ready to orchestrate hundreds of containers across
          a resilient cluster? Jump over to{' '}
          <strong className="text-slate-900 dark:text-white">UnpackKubernetes</strong> or inspect
          the kernel syscalls underneath in{' '}
          <strong className="text-slate-900 dark:text-white">UnpackLinux</strong> below!
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
