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
  cheatsheet: {
    title: 'The Docker commands you will actually use',
    items: [
      { cmd: 'docker run -d -p 8080:80 --name web nginx', does: 'Start nginx in the background, reachable on localhost:8080' },
      { cmd: 'docker ps -a', does: 'List containers, including stopped ones' },
      { cmd: 'docker logs -f web', does: 'Follow a container’s output' },
      { cmd: 'docker exec -it web sh', does: 'Open a shell inside a running container' },
      { cmd: 'docker build -t app:1.0 .', does: 'Build an image from the Dockerfile in this folder' },
      { cmd: 'docker history app:1.0', does: 'Show every layer in an image and its size' },
      { cmd: 'docker stop web && docker rm web', does: 'Stop a container, then delete it' },
      { cmd: 'docker run -v data:/var/lib/postgresql/data postgres', does: 'Keep Postgres data in a named volume' },
      { cmd: 'docker network create appnet', does: 'Create a network where containers find each other by name' },
      { cmd: 'docker compose up -d', does: 'Start every service in compose.yaml' },
      { cmd: 'docker stats', does: 'Live CPU, memory and network use per container' },
      { cmd: 'docker system prune', does: 'Delete stopped containers, unused networks and dangling images' },
    ],
  },
};
