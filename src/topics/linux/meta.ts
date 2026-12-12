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
      id: 'services-and-systemd',
      title: 'How does a server start and keep its services running?',
      short: 'Services & systemd',
      summary:
        'At boot the kernel hands over to systemd as PID 1, which starts every service from its unit file in dependency order, restarts the ones that crash and collects their logs in the journal.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['boot', 'grub', 'initramfs', 'systemd', 'pid 1', 'unit file', 'systemctl', 'journalctl', 'restart policy', 'daemon'],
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
  outcomes: [
    'Explain why programs can’t touch the hardware directly, and watch the system calls they make instead with `strace`.',
    'Trace how fork and exec start a program, stop processes with SIGTERM before SIGKILL, and decode exit codes such as 137.',
    'Read and set permissions such as `640`, and explain why deleting a file that a process still has open frees no space.',
    'Read `free -h` and load average correctly, judging memory by “available” rather than “free”, and load against the number of CPU cores.',
    'Build a container by hand from namespaces and a cgroup, and spot the CPU throttling that quietly adds latency.',
    'Debug a slow server in a fixed order, from the whole machine down to one process, with `top`, `strace`, `lsof` and `journalctl`.',
  ],
  glossary: [
    {
      term: 'Kernel',
      def: 'The core of the operating system and the only program with full control of the hardware. It decides which program runs, how much memory each gets and who may open which file.',
      lesson: 'kernel-and-syscalls',
    },
    {
      term: 'System call',
      def: 'A request from a program to the kernel, such as open a file, read from it, start a process or send data. The CPU switches into kernel mode to carry it out, then back.',
      lesson: 'kernel-and-syscalls',
    },
    {
      term: 'Process',
      def: 'A running program, with its own memory, an ID (the PID), an owner, open files and a parent. A new one starts as a copy of its parent (`fork`), and the copy then loads a new program (`exec`).',
      lesson: 'processes',
    },
    {
      term: 'Signal',
      def: 'A small numbered message the kernel delivers to a process. SIGTERM asks it to stop and lets it clean up first; SIGKILL ends it at once, and the process gets no say.',
      lesson: 'processes',
    },
    {
      term: 'Zombie',
      def: 'A process that has exited but whose parent hasn’t yet collected its exit status. It uses no memory or CPU, only an entry in the process table, and no signal can remove it.',
      lesson: 'processes',
    },
    {
      term: 'Inode',
      def: 'The record behind every file: owner, group, permissions, size, timestamps and where the data lives — everything except the name. A name is just a directory entry pointing at an inode.',
      lesson: 'files-and-permissions',
    },
    {
      term: 'Permission bits',
      def: 'Read, write and execute (r, w, x) for three classes: the file’s owner, its group and everyone else. The kernel applies exactly one class to you, the first that matches, and never combines them.',
      lesson: 'files-and-permissions',
    },
    {
      term: 'File descriptor',
      def: 'A small number a process uses to refer to an open file, pipe or network socket. Every process starts with three: 0 for input, 1 for output and 2 for errors.',
      lesson: 'files-and-permissions',
    },
    {
      term: 'Virtual memory',
      def: 'The private range of addresses each process sees, as if it had the machine to itself. The kernel maps it to real RAM page by page, and only when a page is first used.',
      lesson: 'memory',
    },
    {
      term: 'Page cache',
      def: 'Recently read file data that the kernel keeps in otherwise idle RAM, so the next read skips the disk. It is handed back as soon as programs need the memory, which is why low “free” memory is normal.',
      lesson: 'memory',
    },
    {
      term: 'OOM killer',
      def: 'The part of the kernel that acts when memory is truly exhausted: it picks a process, mostly by how much memory it uses, and kills it with SIGKILL. The victim’s exit code is 137.',
      lesson: 'memory',
    },
    {
      term: 'Load average',
      def: 'The number of tasks running or waiting for a CPU — plus, on Linux, tasks waiting for the disk — averaged over 1, 5 and 15 minutes. Divide it by the number of cores to judge it.',
      lesson: 'cpu-and-load',
    },
    {
      term: 'systemd',
      def: 'The first program the kernel starts, as PID 1. It reads unit files, starts services in the right order, restarts them when they crash and keeps their logs in the journal.',
      lesson: 'services-and-systemd',
    },
    {
      term: 'Namespace',
      def: 'A kernel feature that gives processes their own private copy of one global resource, such as the process list, the mounted files, the network or the hostname. A container gets a new one of most kinds.',
      lesson: 'namespaces-and-cgroups',
    },
    {
      term: 'cgroup',
      def: 'Control group: a set of processes the kernel measures and limits together, for CPU, memory, disk I/O and number of processes. In cgroup v2 it is a folder of files, such as `memory.max` and `cpu.max`.',
      lesson: 'namespaces-and-cgroups',
    },
    {
      term: 'USE method',
      def: 'A checklist for finding a bottleneck: for every resource — CPU, memory, disk, network — check its Utilisation (how busy it is), Saturation (how much work is waiting) and Errors.',
      lesson: 'debugging-toolkit',
    },
  ],
  faq: [
    {
      q: 'Is Linux an operating system or just a kernel?',
      a: 'Strictly speaking, Linux is just the kernel: the program that controls the hardware and that every other program must ask for files, memory and network access. A distribution such as Ubuntu, Debian or Fedora adds the rest — a shell, the everyday commands, a package manager, systemd — to make a complete operating system. In everyday speech, “Linux” means the whole thing.',
    },
    {
      q: 'Why is Linux using all my RAM?',
      a: 'Mostly it is file cache, and that is a good thing. The kernel keeps recently read files in otherwise idle RAM, the page cache, so the next read skips the disk, and hands most of it back as soon as a program needs memory. Judge memory by the “available” column of `free -h`, not “free”: only when available runs low, or the server keeps swapping, are you really short.',
    },
    {
      q: 'Why is my server’s load average higher than its CPU count?',
      a: 'It means work is queueing: more tasks want to run than there are cores to run them. On Linux the load also counts tasks stuck waiting for the disk, so check `top`. Busy CPUs mean you are short of CPU; mostly idle CPUs with a high `wa` point at a slow disk or network file system instead. A short spike is normal, but a 15-minute average above the core count deserves a look.',
    },
    {
      q: 'Should I use kill -9 to stop a process?',
      a: 'Only as a last resort. Plain `kill` sends SIGTERM, which asks the process to stop and gives it a chance to finish its work, flush its data and clean up. `kill -9` sends SIGKILL, which the kernel carries out at once, with no cleanup at all. Send SIGTERM, wait a few seconds, and only then use `-9`: systemd, Docker and Kubernetes all stop programs in that order.',
    },
    {
      q: 'Why is my disk still full after I deleted a big file?',
      a: 'Usually because a process still has the file open. `rm` only removes the name; the kernel frees the data once no name points to it and no process has it open. `sudo lsof +L1` lists deleted files that are still open; restart the process holding one to get the space back. Next time, empty a busy log with `: > big.log` instead of deleting it.',
    },
    {
      q: 'Do I need to learn Linux before Docker?',
      a: 'You can start without it, but it helps a lot, because a container is an ordinary Linux process fenced off with namespaces and limited with cgroups. Many container problems are really Linux problems: an app that ignores SIGTERM, an OOM kill with exit code 137, “permission denied” on a mounted folder. The basics — processes, signals, permissions and memory — cover most of what you’ll meet.',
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
      { cmd: 'sudo systemctl enable --now nginx', does: 'Start a service now and at every boot' },
      { cmd: 'systemctl status nginx', does: 'Is it running, since when, and its latest log lines' },
      { cmd: 'journalctl -u nginx -f', does: 'Follow the logs of a systemd service' },
      { cmd: 'dmesg -T | grep -i oom', does: 'Find processes the out-of-memory killer stopped' },
    ],
  },
};
