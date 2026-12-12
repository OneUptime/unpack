import type { TopicMeta } from '../../content/types.ts';

export const linux: TopicMeta = {
  slug: 'linux',
  headline: 'Linux, unpacked.',
  next: ['docker', 'networking'],
  lessons: [
    {
      id: 'kernel-and-syscalls',
      title: 'What does the kernel actually do?',
      short: 'Kernel & syscalls',
      summary:
        'Programs can’t touch hardware directly — they ask the kernel through system calls, and the kernel does the risky work for them.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['user space', 'kernel space', 'system call', 'ring 0', 'strace'],
    },
    {
      id: 'processes',
      title: 'What is a process?',
      short: 'Processes',
      summary:
        'A process is a running program with its own memory, an ID and a parent — fork, exec and signals are how processes are born, change and die.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['pid', 'fork', 'exec', 'signal', 'sigterm', 'sigkill', 'zombie', 'process tree'],
    },
    {
      id: 'files-and-permissions',
      title: 'How do files and permissions really work?',
      short: 'Files & permissions',
      summary:
        'A filename is just a pointer to an inode, and three groups of read, write and execute bits decide who can do what with it.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['inode', 'chmod', 'chown', 'rwx', 'hard link', 'symlink', 'file descriptor'],
    },
    {
      id: 'memory',
      title: 'Where does all the memory go?',
      short: 'Memory',
      summary:
        'Each process gets its own virtual memory; the kernel maps it to real RAM page by page, uses spare RAM as cache, and kills a process when it truly runs out.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['virtual memory', 'page cache', 'swap', 'oom killer', 'free -h', 'rss'],
    },
    {
      id: 'cpu-and-load',
      title: 'What does load average really mean?',
      short: 'CPU & load',
      summary:
        'The scheduler time-slices many runnable tasks across a few cores; load average counts how many tasks are running or waiting their turn.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['scheduler', 'run queue', 'load average', 'cpu cores', 'context switch', 'iowait'],
    },
    {
      id: 'namespaces-and-cgroups',
      title: 'How do you build a container from scratch?',
      short: 'Namespaces & cgroups',
      summary:
        'A container is a normal process placed in its own namespaces, which limit what it can see, and cgroups, which limit what it can use.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['namespace', 'cgroup', 'unshare', 'chroot', 'container'],
    },
    {
      id: 'debugging-toolkit',
      title: 'How do you debug a misbehaving server?',
      short: 'Debugging toolkit',
      summary:
        'A handful of tools — top, ps, strace, lsof, ss and journalctl — answer almost every “why is this box slow?” question if you ask in the right order.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['top', 'htop', 'strace', 'lsof', 'ss', 'journalctl', 'dmesg', 'troubleshooting'],
    },
  ],
  cheatsheet: {
    title: 'Everyday commands for looking inside a Linux box',
    items: [
      { cmd: 'top', does: 'Live view of CPU, memory and the busiest processes' },
      { cmd: 'ps aux --sort=-%mem | head', does: 'The processes using the most memory right now' },
      { cmd: 'free -h', does: 'Memory in use — the “available” column is the one that matters' },
      { cmd: 'uptime', does: 'Load averages over 1, 5 and 15 minutes' },
      { cmd: 'df -h', does: 'Free disk space on every filesystem' },
      { cmd: 'ls -li', does: 'List files with their inode numbers' },
      { cmd: 'chmod 640 notes.txt', does: 'Owner can read and write, group can read, others get nothing' },
      { cmd: 'kill -TERM 4242', does: 'Politely ask process 4242 to exit' },
      { cmd: 'strace -p 4242', does: 'Watch every system call a process makes' },
      { cmd: 'lsof -p 4242', does: 'Files and network sockets a process has open' },
      { cmd: 'journalctl -u nginx -f', does: 'Follow the logs of a systemd service' },
      { cmd: 'dmesg -T | grep -i oom', does: 'Find processes the out-of-memory killer stopped' },
    ],
  },
};
