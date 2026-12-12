import type { TopicMeta } from '../../content/types.ts';

export const docker: TopicMeta = {
  slug: 'docker',
  headline: 'Docker, unpacked.',
  next: ['kubernetes', 'linux'],
  lessons: [
    {
      id: 'what-is-a-container',
      title: 'What is a container, really?',
      short: 'Containers',
      summary:
        'A container is an ordinary process that the Linux kernel runs with blinders on — it shares the host’s kernel instead of booting its own.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['container vs vm', 'virtual machine', 'hypervisor', 'kernel', 'isolation'],
    },
    {
      id: 'images-and-layers',
      title: 'What is inside a Docker image?',
      short: 'Images & layers',
      summary:
        'An image is a stack of read-only filesystem layers, one per Dockerfile step — and Docker reuses every layer that hasn’t changed.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['dockerfile', 'build cache', 'layer caching', 'overlayfs', 'union filesystem'],
    },
    {
      id: 'registries',
      title: 'Where do images come from, and how do you share them?',
      short: 'Registries',
      summary:
        'Images live in registries. A name like ghcr.io/acme/api:1.4 says where to find one, a tag is a label that can move, and a digest pins the exact bytes forever.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['docker pull', 'docker push', 'docker hub', 'tag', 'latest', 'digest', 'sha256', 'manifest', 'ghcr', 'ecr', 'multi-arch'],
    },
    {
      id: 'container-lifecycle',
      title: 'What happens when you run, stop and remove a container?',
      short: 'Lifecycle',
      summary:
        'A container moves through created, running, stopped and removed — and its writable layer lives exactly as long as the container does.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['docker run', 'docker stop', 'docker rm', 'exit code', 'restart policy'],
    },
    {
      id: 'volumes',
      title: 'How do you keep data when a container dies?',
      short: 'Volumes',
      summary:
        'Anything written inside a container disappears with it; volumes and bind mounts keep data outside the container so it survives.',
      level: 'Intermediate',
      minutes: 6,
      keywords: ['bind mount', 'named volume', 'tmpfs', 'persistence', 'database data'],
    },
    {
      id: 'networking',
      title: 'How do containers talk to each other and the world?',
      short: 'Networking',
      summary:
        'Containers get private IPs on a virtual bridge, find each other by name through Docker’s DNS, and reach the outside world through published ports.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['bridge network', 'port mapping', '-p 8080:80', 'docker compose', 'service discovery'],
    },
    {
      id: 'compose',
      title: 'How do you run a whole app with Docker Compose?',
      short: 'Compose',
      summary:
        'Compose describes every container your app needs — services, networks and volumes — in one compose.yaml, and docker compose up builds it all with one command.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['docker compose', 'compose.yaml', 'docker-compose.yml', 'depends_on', 'healthcheck', 'service_healthy', 'environment', '.env', 'multi-container'],
    },
    {
      id: 'debugging',
      title: 'How do you debug a container that misbehaves?',
      short: 'Debugging',
      summary:
        'Ask four questions in order — is it running, what did it say, what does it see, what is it using — and docker ps, logs, exec, inspect and stats answer them.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['docker logs', 'docker exec', 'docker inspect', 'docker stats', 'crash loop', 'restarting', 'unhealthy', 'port mapping', 'troubleshooting'],
    },
    {
      id: 'namespaces-and-cgroups',
      title: 'How does Docker actually isolate a container?',
      short: 'Under the hood',
      summary:
        'Linux namespaces control what a container can see; cgroups control how much CPU and memory it can use. That is the whole trick.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['namespace', 'cgroup', 'pid 1', 'oom killed', 'memory limit', 'runc'],
    },
    {
      id: 'production-images',
      title: 'How do you build a small, safe, production-ready image?',
      short: 'Production images',
      summary:
        'Multi-stage builds leave build tools behind, a non-root user limits the blast radius, and a proper PID 1 lets your app shut down cleanly.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['multi-stage build', 'distroless', 'non-root', 'sigterm', 'healthcheck', 'image size'],
    },
  ],
  outcomes: [
    'Explain what a container really is — a Linux process with blinders on — and why it starts in milliseconds.',
    'Write a Dockerfile whose build cache skips the slow steps, and read any image layer by layer with `docker history`.',
    'Pull, tag and push images, and pin a release by digest so every server runs exactly the same bytes.',
    'Keep data safe in volumes, and connect containers to each other by name instead of by IP address.',
    'Run a whole multi-container app from one `compose.yaml`, and debug a misbehaving container with `logs`, `exec` and `inspect`.',
    'Ship small, non-root production images that stop cleanly when asked.',
  ],
  glossary: [
    {
      term: 'Container',
      def: 'An ordinary Linux process that the kernel fences off: it sees its own files, processes and network, and can be capped on CPU and memory.',
      lesson: 'what-is-a-container',
    },
    {
      term: 'Image',
      def: 'The read-only template a container starts from: your app plus every file it needs, stored as a stack of layers.',
      lesson: 'images-and-layers',
    },
    {
      term: 'Dockerfile',
      def: 'The recipe for an image: a base to start `FROM`, files to `COPY`, commands to `RUN` and the program to start with `CMD`.',
      lesson: 'images-and-layers',
    },
    {
      term: 'Layer',
      def: 'The files one Dockerfile step added or changed. Layers are identified by a hash of their contents, so images share them and builds reuse them.',
      lesson: 'images-and-layers',
    },
    {
      term: 'Build cache',
      def: 'Layers Docker has already built. If a step and every step before it are unchanged, Docker reuses the layer instead of running the step again.',
      lesson: 'images-and-layers',
    },
    {
      term: 'Registry',
      def: 'A server that stores and hands out images, such as Docker Hub, GitHub Container Registry or Amazon ECR. You `push` to it and `pull` from it.',
      lesson: 'registries',
    },
    {
      term: 'Tag',
      def: 'A human-friendly label for one version of an image, such as `1.4` or `latest`. Anyone who can push can move a tag to a different image.',
      lesson: 'registries',
    },
    {
      term: 'Digest',
      def: 'An image’s fingerprint, `sha256:…`, calculated from its contents. It can never point at anything else, so pulling by digest always gives the same bytes.',
      lesson: 'registries',
    },
    {
      term: 'Writable layer',
      def: 'The thin, private layer on top of the image where a running container writes its changes. It is deleted together with the container.',
      lesson: 'container-lifecycle',
    },
    {
      term: 'Volume',
      def: 'Storage outside any container’s writable layer, so data survives when the container is removed. A bind mount does the same with a folder you choose on the host.',
      lesson: 'volumes',
    },
    {
      term: 'Published port',
      def: '`-p 8080:80` forwards traffic that arrives on the host’s port 8080 to port 80 inside the container. Without it, nothing outside can reach the container.',
      lesson: 'networking',
    },
    {
      term: 'Compose',
      def: 'Docker’s tool for multi-container apps: one `compose.yaml` lists the services, networks and volumes, and `docker compose up` creates them all.',
      lesson: 'compose',
    },
    {
      term: 'Namespace',
      def: 'A Linux feature that gives a process its own private view of one kind of thing: process IDs, mounted files, the network or the hostname.',
      lesson: 'namespaces-and-cgroups',
    },
    {
      term: 'cgroup',
      def: 'A Linux feature that limits and measures what a group of processes uses: CPU time, memory, disk I/O and the number of processes.',
      lesson: 'namespaces-and-cgroups',
    },
    {
      term: 'Multi-stage build',
      def: 'A Dockerfile with more than one `FROM`: build in a large image with all the tools, then copy only the results into a small final image.',
      lesson: 'production-images',
    },
  ],
  faq: [
    {
      q: 'Is a container just a lightweight virtual machine?',
      a: 'Not quite. A virtual machine boots its own operating-system kernel on virtual hardware. A container is an ordinary process on the host that shares the host’s kernel, fenced off with namespaces and limited with cgroups. That is why containers start in milliseconds and use far less memory — and also why their walls are a little thinner than a VM’s.',
    },
    {
      q: 'What is the difference between an image and a container?',
      a: 'An image is the read-only template: files plus settings such as the command to run. A container is one running (or stopped) instance of an image, with a thin writable layer of its own on top. One image can start any number of containers, the way one program file can run as many processes.',
    },
    {
      q: 'Do I need Docker Desktop on a Mac or on Windows?',
      a: 'You need something that provides a Linux kernel, because containers share the kernel of the machine they run on and macOS and Windows don’t have a Linux one. Docker Desktop runs a small Linux virtual machine and puts your containers inside it; alternatives such as Podman Desktop, Rancher Desktop or Colima do the same. On a Linux machine, Docker Engine is all you need.',
    },
    {
      q: 'Docker or Kubernetes: which one do I need?',
      a: 'Usually both, for different jobs. Docker builds images and runs containers on one machine. Kubernetes runs containers across many machines and keeps them healthy: it restarts crashed ones, spreads the load and rolls out new versions gradually. Learn Docker first — Kubernetes assumes you already know what an image and a container are.',
    },
    {
      q: 'Where should a database keep its data?',
      a: 'Never only inside the container, because its writable layer is deleted with it. Put the database files in a named volume, for example `-v pgdata:/var/lib/postgresql/data`, and back that volume up like any other disk. The container itself then becomes disposable: replace it, upgrade it, and the data stays.',
    },
    {
      q: 'Why is my image so big, and does it matter?',
      a: 'Usually the base image ships a full operating system, build tools were left behind, or the build copied in files it didn’t need. It matters because every new server has to download the image before it can start, and every extra package is something to patch. A slim base, a multi-stage build and a `.dockerignore` file fix most of it, and `docker history` shows which layer is heavy.',
    },
  ],
  cheatsheet: {
    title: 'The Docker commands you will actually use',
    items: [
      { cmd: 'docker run -d -p 8080:80 --name web nginx', does: 'Start nginx in the background, reachable on localhost:8080' },
      { cmd: 'docker ps -a', does: 'List containers, including stopped ones' },
      { cmd: 'docker logs -f --tail 100 web', does: 'Show a container’s last 100 lines of output, then keep following' },
      { cmd: 'docker exec -it web sh', does: 'Open a shell inside a running container' },
      { cmd: 'docker inspect web', does: 'Every detail of a container: its config, state, mounts and network' },
      { cmd: 'docker build -t app:1.0 .', does: 'Build an image from the Dockerfile in this folder' },
      { cmd: 'docker history app:1.0', does: 'Show every layer in an image and its size' },
      { cmd: 'docker tag app:1.0 ghcr.io/acme/app:1.0', does: 'Give an image a name that points at a registry' },
      { cmd: 'docker push ghcr.io/acme/app:1.0', does: 'Upload the image’s missing layers to that registry' },
      { cmd: 'docker stop web && docker rm web', does: 'Stop a container, then delete it' },
      { cmd: 'docker volume create pgdata', does: 'Create a named volume for data that must outlive containers' },
      { cmd: 'docker network create appnet', does: 'Create a network where containers find each other by name' },
      { cmd: 'docker compose up -d', does: 'Create and start every service in compose.yaml, in the background' },
      { cmd: 'docker compose logs -f api', does: 'Follow the output of one Compose service' },
      { cmd: 'docker compose down', does: 'Stop and remove the app’s containers and network (volumes stay)' },
      { cmd: 'docker stats', does: 'Live CPU, memory and network use per container' },
      { cmd: 'docker system prune', does: 'Delete stopped containers, unused networks, dangling images and build cache' },
    ],
  },
};
