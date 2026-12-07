import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Stethoscope, Terminal } from 'lucide-react';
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
import { ChmodInodeLab } from './ChmodInodeLab';
import { ContainerPrimitivesLab } from './ContainerPrimitivesLab';
import { CpuLoadAverageLab } from './CpuLoadAverageLab';
import { LinuxHeroMonitor } from './LinuxHeroMonitor';
import { MemoryOomLab } from './MemoryOomLab';
import { ProcessTreeLab } from './ProcessTreeLab';
import { SyscallCrossingLab } from './SyscallCrossingLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'kernel-user-syscalls',
    number: '01',
    title: 'Kernel Space vs User Space & Syscalls',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'processes-trees-signals',
    number: '02',
    title: 'Processes, Trees, States & Signals',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'filesystem-inodes-chmod',
    number: '03',
    title: 'Filesystem, Inodes & chmod Permissions',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'virtual-memory-oom',
    number: '04',
    title: 'Virtual Memory, Page Cache & OOM Killer',
    difficulty: 'Intermediate',
    readTime: '7 min',
  },
  {
    id: 'cpu-scheduler-load-average',
    number: '05',
    title: 'CPU Scheduler, Run Queues & Load Average',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'namespaces-cgroups',
    number: '06',
    title: 'Namespaces & cgroups v2 (Containers)',
    difficulty: 'Advanced',
    readTime: '6 min',
  },
  {
    id: 'systemd-ebpf-debugging',
    number: '07',
    title: 'systemd, eBPF & Production Debugging',
    difficulty: 'Advanced',
    readTime: '6 min',
  },
];

interface TriageScenario {
  id: string;
  symptom: string;
  useAxis: string;
  command: string;
  output: string;
  diagnosis: string;
  fix: string;
}

const TRIAGE_SCENARIOS: TriageScenario[] = [
  {
    id: 'disk-load',
    symptom: 'Load Average is 14.2, but CPU is only 12% busy!',
    useAxis: 'Storage Saturation',
    command: 'iostat -xz 1 2 && vmstat 1 2',
    output: `Device   r/s    w/s   await   aqu-sz  %util
nvme0n1  42.0  890.0  184.60   12.40  99.8%
--- vmstat ---
procs  r  b   wa
       1 13   78   # 13 processes blocked in D state (78% iowait!)`,
    diagnosis:
      '13 processes are stuck in Uninterruptible Sleep (D state) waiting on an overloaded disk (184 ms await, 99.8% util). Linux counts D-state tasks in Load Average.',
    fix: 'Run `pidstat -d 1` or `iotop` to find which process is hammering writes (often runaway logging, unindexed DB queries, or backup compression).',
  },
  {
    id: 'oom-137',
    symptom: 'API service silently restarted with Exit Code 137',
    useAxis: 'Memory Errors',
    command: 'dmesg -T | grep -i -E "oom|killed process" && journalctl -u node-api -n 5',
    output: `[Mon Dec 07 11:42:08] Memory cgroup out of memory: Killed process 4821 (node)
  total-vm:1420300kB, anon-rss:524288kB, file-rss:12800kB
systemd[1]: node-api.service: Main process exited, code=killed, status=9/KILL`,
    diagnosis:
      'Exit code 137 = 128 + 9 (SIGKILL). The Linux OOM Killer (or cgroup memory.max limit) terminated the process because it ran out of RAM.',
    fix: 'Capture a heap snapshot before the limit, raise `MemoryMax=` in systemd / Kubernetes limits if legitimate growth, and monitor `memory.current` vs `memory.max`.',
  },
  {
    id: 'deleted-disk',
    symptom: 'Disk is 100% full (`df -h`), but deleting 40 GB log freed 0 bytes!',
    useAxis: 'Filesystem Inode / FD Leak',
    command: 'sudo lsof +L1 | grep deleted',
    output: `COMMAND   PID  USER   FD   TYPE  SIZE/OFF  NLINK  NAME
nginx     412  www    7w   REG   42.8G         0  /var/log/nginx/access.log (deleted)`,
    diagnosis:
      'Running `rm` only unlinked the filename (`NLINK = 0`), but nginx PID 412 still holds open File Descriptor 7w to that inode! The kernel cannot free the 42.8 GB blocks until FD 7w closes.',
    fix: 'Send `SIGHUP` or `SIGUSR1` (`nginx -s reopen`) so nginx closes and reopens its log file cleanly — instantly reclaiming all 42.8 GB without restarting the server!',
  },
  {
    id: 'port-in-use',
    symptom: 'App fails to start: `EADDRINUSE: address already in use :::8080`',
    useAxis: 'Network Sockets',
    command: 'sudo ss -tulpn | grep :8080',
    output: `tcp  LISTEN  0  511  0.0.0.0:8080  0.0.0.0:*  users:(("node",pid=1932,fd=21))`,
    diagnosis:
      'Another leftover process (`node`, PID 1932) is already bound to TCP port 8080 on all interfaces (`0.0.0.0`).',
    fix: 'Inspect what PID 1932 is (`ps -fp 1932`), stop the old service gracefully (`systemctl stop` or `kill -15 1932`), and restart your new service.',
  },
];

function ProductionTriageWorkbench() {
  const [selectedId, setSelectedId] = useState<string>(TRIAGE_SCENARIOS[0].id);
  const current =
    TRIAGE_SCENARIOS.find((s) => s.id === selectedId) ?? TRIAGE_SCENARIOS[0];

  return (
    <div className="my-6 overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-4 sm:px-5 py-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            Interactive Production Incident Triage Playbook
          </span>
        </div>
        <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
          USE Method
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {TRIAGE_SCENARIOS.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                  active
                    ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 ring-2 ring-amber-500/20'
                    : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/50 hover:border-zinc-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1">
                  {item.useAxis}
                </div>
                <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-snug">
                  {item.symptom}
                </div>
              </button>
            );
          })}
        </div>

        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-3"
        >
          <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3.5 text-slate-200">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-400 mb-2">
              <Terminal className="h-3.5 w-3.5" />$ {current.command}
            </div>
            <pre className="overflow-x-auto font-mono text-[11.5px] leading-5 text-slate-300">
              {current.output}
            </pre>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-200 mb-1">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Root Cause
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {current.diagnosis}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-200 mb-1">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Production Fix
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {current.fix}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function LinuxSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  const site = SITES.linux;

  return (
    <SiteLayout
      site={site}
      chapters={CHAPTERS}
      heroVisual={<LinuxHeroMonitor />}
      onNavigateSite={onNavigateSite}
    >
      {/* ================= CHAPTER 01 ================= */}
      <ChapterSection
        id="kernel-user-syscalls"
        number="01"
        title="Kernel Space vs User Space & System Calls"
        subtitle="Why Linux splits every computer into two strictly guarded worlds — and how your applications politely ask the kernel to touch hardware."
        difficulty="Beginner"
        readTime="6 min"
      >
        <p>
          Almost every cloud server, Docker container, Kubernetes node, Android phone, and
          supercomputer on Earth runs on the <strong>Linux kernel</strong>. Yet to most developers,
          the kernel feels like a mysterious black box beneath their terminal.
        </p>
        <p>
          At its core, Linux solves one foundational problem: <strong>how do hundreds of untrusted
          programs safely share the exact same CPU, RAM, disks, and network card without crashing
          each other or stealing each other&apos;s secrets?</strong> The answer is a hardware-enforced
          wall enforced by your CPU itself, dividing memory and execution into{' '}
          <strong>User Space (Ring 3)</strong> and <strong>Kernel Space (Ring 0)</strong>.
        </p>

        <Callout type="analogy" title="The Restaurant Analogy: Dining Room vs Kitchen">
          Think of a Linux machine like a busy restaurant. <strong>User Space (Ring 3)</strong> is
          the <strong>dining room</strong> where your apps (Node.js, Python, Postgres, curl) sit.{' '}
          <strong>Kernel Space (Ring 0)</strong> is the <strong>commercial kitchen</strong> where the
          dangerous equipment lives — high-voltage stoves (CPU), pantry (NVMe disks), and delivery
          docks (network cards). Guests are never allowed to stroll into the kitchen and grab knives
          themselves — one buggy guest would burn the building down! Instead, guests hand formal
          orders through a strict service window: <strong>System Calls (syscalls)</strong>. The
          kitchen verifies the order, executes it safely, and slides the result back out.
        </Callout>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'User Space (Ring 3)',
              badge: 'Unprivileged',
              description:
                'Where all normal programs run. If an app crashes (segfaults), the kernel kills only that process while the rest of the server keeps humming.',
            },
            {
              title: 'System Calls (Syscalls)',
              badge: '~450 APIs',
              description:
                'The narrow, audited gateway (read, write, openat, fork, socket, mmap) programs invoke via libc to request kernel services.',
            },
            {
              title: 'Kernel Space (Ring 0)',
              badge: 'Full Hardware',
              description:
                'Runs the VFS, Process Scheduler, Virtual Memory (MMU), TCP/IP Network Stack, and device drivers with direct access to hardware.',
            },
          ]}
        />

        <p>
          Every single time your program reads a file, prints to the screen, allocates memory, or
          opens a network connection, the CPU pauses User Space, executes a special{' '}
          <code>syscall</code> trap instruction to elevate to Ring 0, runs kernel code, and returns
          via <code>sysret</code>. Try firing four real operations below and watch the privilege
          crossing happen live:
        </p>

        <SyscallCrossingLab />

        <p>
          One of the greatest superpowers in Linux debugging is <code>strace</code>. Because every
          program <em>must</em> talk to the outside world through syscalls, <code>strace</code> lets
          you spy on any running binary — even without source code — to see every file it opens,
          every network connection it attempts, and where it hangs:
        </p>

        <CodeBlock
          filename="terminal — tracing syscalls with strace"
          code={`# Trace file I/O syscalls made by a simple command
strace -e trace=openat,read,write cat /etc/hosts

# Attach to an already-running process and print a latency summary table
sudo strace -c -p 889

# Find out which config files an app tried (and failed!) to open
strace -e trace=openat -f nginx -t 2>&1 | grep ENOENT`}
        />

        <QuickCheck
          question="Why can't a normal Python or Node.js process directly read sectors off an NVMe SSD without making a syscall?"
          options={[
            'Because Python and Node.js are interpreted languages; compiled C programs can bypass the kernel freely.',
            'Because processes execute in unprivileged CPU Ring 3; the hardware blocks direct device access so the kernel can enforce permissions and isolation.',
            'Because NVMe disks only speak HTTP and require a local web server.',
            'Because syscalls are optional performance optimizations that cache disk reads.',
          ]}
          correctIndex={1}
          explanation="Even a compiled C or Rust binary runs in unprivileged Ring 3! The CPU hardware itself traps direct privileged instructions, forcing every app to go through the kernel's syscall gate so permissions, multi-tenancy, and memory safety hold."
        />
      </ChapterSection>

      {/* ================= CHAPTER 02 ================= */}
      <ChapterSection
        id="processes-trees-signals"
        number="02"
        title="Processes, Trees, States & Signals"
        subtitle="From PID 1 (systemd) down to every worker thread: how Linux births processes with fork() + exec(), tracks states, and stops them with signals."
        difficulty="Beginner"
        readTime="7 min"
      >
        <p>
          A <strong>program</strong> is just an inert executable file sitting on disk (like{' '}
          <code>/usr/sbin/nginx</code>). A <strong>process</strong> is a <em>living instance</em> of
          that program — complete with its own Process ID (<code>PID</code>), virtual memory space,
          open file descriptors, and execution state.
        </p>
        <p>
          When Linux finishes booting the kernel, it launches exactly one User Space ancestor:{' '}
          <strong>
            <code>PID 1</code> (usually <code>systemd</code>)
          </strong>
          . Every other process on the machine is a child, grandchild, or descendant of PID 1,
          forming one unbroken family tree. Every process also carries a single-letter kernel state:
          <code>R</code> (Running/Runnable), <code>S</code> (Interruptible Sleep), <code>D</code>{' '}
          (Uninterruptible Disk I/O Sleep), <code>Z</code> (Zombie), or <code>T</code> (Stopped —
          paused by a debugger or <code>Ctrl+Z</code> / <code>SIGSTOP</code> until resumed with{' '}
          <code>SIGCONT</code>).
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'R — Running / Runnable',
              badge: 'Active',
              description:
                'Either actively executing instructions on a CPU core right now, or sitting in the Run Queue eager for its next millisecond slice.',
            },
            {
              title: 'S — Interruptible Sleep',
              badge: 'Waiting',
              description:
                'Quietly resting while waiting for an event (like a network packet, timer, or keystroke). Consumes 0% CPU and wakes instantly on signals.',
            },
            {
              title: 'D — Uninterruptible Sleep',
              badge: 'Kernel I/O',
              description:
                'Deep inside kernel I/O (usually waiting on disk or NFS). Ignores ALL signals — even SIGKILL (9) — until the hardware responds!',
            },
            {
              title: 'Z — Zombie (<defunct>)',
              badge: 'Unreaped',
              description:
                'Already finished running and freed its RAM, but its PID slot stays in the process table until its parent calls wait() to read its exit code.',
            },
            {
              title: 'SIGTERM (Signal 15)',
              badge: 'Graceful',
              description:
                'Polite shutdown request ("please wrap up"). Apps can catch SIGTERM to finish active HTTP requests, close DB connections, and flush logs.',
            },
            {
              title: 'SIGKILL (Signal 9)',
              badge: 'Instant',
              description:
                'Handed straight to the kernel — apps CANNOT catch or ignore it. Terminates immediately, risking corrupted writes or dropped user requests.',
            },
          ]}
        />

        <p>
          Experiment directly with a live Linux process tree below. Click any process, spawn new
          children with <code>fork()</code>, compare graceful <code>SIGTERM (15)</code> vs ruthless{' '}
          <code>SIGKILL (9)</code>, trigger a config reload with <code>SIGHUP (1)</code>, and see
          why you can never <code>kill -9</code> a Zombie process!
        </p>

        <ProcessTreeLab />

        <DeepDive title="How fork() + exec() Works — and Copy-on-Write (CoW) Magic">
          <p>
            Unlike Windows (which spawns brand-new processes from scratch), Unix and Linux split
            process creation into two elegant steps:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              <strong>
                <code>fork()</code> (or <code>clone()</code>):
              </strong>{' '}
              Creates an almost identical twin of the parent process.
            </li>
            <li>
              <strong>
                <code>execve()</code>:
              </strong>{' '}
              Replaces the child&apos;s memory image with a brand-new binary (like running{' '}
              <code>ls</code> from <code>bash</code>), while keeping the same PID and open stdin/stdout
              pipes!
            </li>
          </ol>
          <p>
            Wait — if a 4 GB Redis or Postgres server calls <code>fork()</code>, doesn&apos;t copying
            4 GB of RAM stall the server? <strong>No!</strong> Linux uses{' '}
            <strong>Copy-on-Write (CoW)</strong>: <code>fork()</code> only copies the tiny page
            tables and marks all shared physical RAM pages <em>Read-Only</em>. It finishes in
            microseconds! Only if either the parent or child actually <em>writes</em> to a page does
            the CPU trigger a page fault and duplicate that single 4 KB page on demand.
          </p>
        </DeepDive>

        <DeepDive title="Uninterruptible Sleep (D State): The Process Even kill -9 Cannot Kill">
          <p>
            Every Linux operator eventually encounters a frozen process that completely ignores{' '}
            <code>kill -9</code>. Look at its status column in <code>ps aux</code> and you&apos;ll
            almost certainly see <strong><code>D</code></strong> (Uninterruptible Sleep).
          </p>
          <p>
            Signals in Linux are only delivered to a process when it transitions back from Kernel
            Space to User Space. A process in <code>D</code> state is blocked mid-syscall inside a
            kernel driver (most famously a hung NFS network mount or a dying hard drive) holding
            internal kernel locks. Killing it mid-driver could leave kernel memory corrupted. Your{' '}
            <code>SIGKILL</code> isn&apos;t lost — it&apos;s queued and will take effect the
            millisecond the I/O finishes or times out (or the mount is forcefully unmounted / host
            rebooted).
          </p>
        </DeepDive>

        <CodeBlock
          filename="terminal — inspecting processes & sending signals"
          code={`# Show the full process family tree with PIDs and states
ps auxf
pstree -p

# Find all Zombie (Z) or Uninterruptible Disk-Wait (D) processes
ps -eo pid,ppid,stat,comm | awk '$3 ~ /^[ZD]/'

# Graceful shutdown first (SIGTERM 15), reload config (SIGHUP 1), last resort (SIGKILL 9)
kill -15 702          # Graceful: app catches signal and drains connections
kill -HUP 410         # Reload nginx config without dropping active clients
kill -9 702           # Emergency only: kernel terminates immediately`}
        />
      </ChapterSection>

      {/* ================= CHAPTER 03 ================= */}
      <ChapterSection
        id="filesystem-inodes-chmod"
        number="03"
        title="Filesystem, Inodes & chmod Permissions"
        subtitle="Why Linux says 'everything is a file', why filenames don't store data, and how chmod octal numbers really work."
        difficulty="Beginner"
        readTime="7 min"
      >
        <p>
          Linux has a remarkably unified design philosophy: <strong>&ldquo;Everything is a file.&rdquo;</strong>{' '}
          Regular text documents, directories, physical disks, random-number generators, network
          sockets, and even live kernel statistics in RAM are all exposed through one unified tree
          starting at root <code>/</code>, readable with the exact same <code>open()</code> /{' '}
          <code>read()</code> / <code>write()</code> syscalls.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '/proc',
              badge: 'Virtual Kernel FS',
              description:
                'Not stored on disk! A live window into kernel RAM: /proc/cpuinfo, /proc/meminfo, and /proc/<PID>/ for every running process.',
            },
            {
              title: '/dev',
              badge: 'Hardware Devices',
              description:
                'Special device nodes like /dev/nvme0n1 (SSD), /dev/null (black hole that discards writes), and /dev/urandom (crypto randomness).',
            },
            {
              title: '/etc & /var',
              badge: 'Config & Data',
              description:
                '/etc holds system-wide configuration (nginx, sshd, hosts); /var holds variable runtime files like logs (/var/log) and databases.',
            },
          ]}
        />

        <Callout type="analogy" title="Directories vs Inodes: Library Catalog vs Book">
          A classic beginner surprise in Linux is that <strong>a filename does NOT contain the
          file&apos;s data or permissions</strong>! A directory is just a tiny lookup table mapping a
          human-readable name (<code>app.log</code>) to a secret serial number called an{' '}
          <strong>Inode</strong> (e.g., <code>Inode #4821</code>). The Inode holds the owner,{' '}
          <code>chmod</code> permissions, timestamps, a <strong>reference count (link count)</strong>,
          and pointers to the actual disk blocks. A <strong>Hard Link</strong> adds a second name
          pointing straight to that same Inode; a <strong>Symlink</strong> is just a sticky note
          containing a text path (<code>&quot;app.log&quot;</code>).
        </Callout>

        <p>
          Use both panels in Lab 03 below: first decode how <code>r (4)</code>, <code>w (2)</code>,
          and <code>x (1)</code> bits combine into octal numbers like <code>chmod 755</code> and{' '}
          <code>chmod 600</code>; then click <strong><code>rm app.log</code></strong> to watch why a
          Hard Link survives completely unharmed while a Symlink breaks with <code>ENOENT</code>!
        </p>

        <ChmodInodeLab />

        <Callout type="warning" title="Production Gotcha: Deleting a Huge Log File Doesn't Always Free Disk Space!">
          Remember the two rules for freeing an Inode&apos;s disk blocks: (1) its directory{' '}
          <code>refcount</code> must reach <code>0</code>, <strong>AND</strong> (2) zero running
          processes can hold an open file descriptor to it. If you run{' '}
          <code>rm /var/log/huge.log</code> while a daemon is still writing to it, the filename
          vanishes from <code>ls</code>, yet <code>df -h</code> still reports 100% disk full! Find
          those hidden open-but-deleted files instantly with <code>lsof +L1</code>.
        </Callout>

        <CodeBlock
          filename="terminal — inspecting inodes, links, permissions & open files"
          code={`# Show inode numbers (-i) and link counts (column 3)
ls -li app.log app-hard.log app-sym.log

# Inspect full inode metadata (inode #, links, permissions, timestamps)
stat app.log

# Create a hard link vs a symbolic link
ln app.log app-hard.log        # Same inode! Refcount increments 1 -> 2
ln -s app.log app-sym.log      # Separate symlink inode pointing to path "app.log"

# Lock down an SSH private key (Owner read/write ONLY)
chmod 600 ~/.ssh/id_ed25519

# Find deleted files still occupying disk space because a process holds them open
sudo lsof +L1`}
        />

        <QuickCheck
          question="You create a hard link `backup.log` pointing to `app.log` (both share Inode #4821, refcount = 2), plus a symlink `latest.log -> app.log`. Then you run `rm app.log`. What happens?"
          options={[
            'Both backup.log and latest.log break immediately because the original file was deleted.',
            'backup.log stays completely intact (Inode #4821 refcount drops to 1), while latest.log becomes a broken dangling symlink (ENOENT).',
            'latest.log automatically redirects to backup.log, while backup.log is deleted.',
            'Linux blocks `rm app.log` with an error until all links are deleted first.',
          ]}
          correctIndex={1}
          explanation="Because `rm` simply calls the `unlink()` syscall on one directory entry, Inode #4821's reference count drops from 2 to 1 — keeping all disk data blocks intact for `backup.log`. Meanwhile, `latest.log` stores the path string 'app.log', which no longer exists, causing ENOENT."
        />
      </ChapterSection>

      {/* ================= CHAPTER 04 ================= */}
      <ChapterSection
        id="virtual-memory-oom"
        number="04"
        title="Virtual Memory, Page Cache & The OOM Killer"
        subtitle="Clearing up the #1 Linux misconception ('Linux ate my RAM!'), decoding RSS vs VSZ, and watching the kernel's OOM Killer strike."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <p>
          Every Linux process believes it owns a giant, private, contiguous expanse of memory from
          address <code>0x0</code> upward. In reality, the CPU&apos;s{' '}
          <strong>Memory Management Unit (MMU)</strong> slices memory into tiny <strong>4 KB pages</strong>{' '}
          and maps each process&apos;s <em>virtual</em> pages onto scattered <em>physical</em> RAM
          frames behind the scenes.
        </p>
        <p>
          That indirection explains why you see two very different memory numbers in <code>ps</code>{' '}
          or <code>top</code>: <strong>VSZ (Virtual Size)</strong> is all the address space a
          process has <em>reserved</em> (including shared libraries and untouched <code>mmap</code>{' '}
          regions), while <strong>RSS (Resident Set Size)</strong> is the actual physical RAM pages
          currently loaded for that process.
        </p>

        <Callout type="analogy" title="Why 'Free RAM' Looks Tiny: The Reference Books on Your Desk">
          Beginners panic when <code>free -h</code> shows only 300 MB of <code>free</code> RAM on a
          16 GB server: <em>&ldquo;Linux ate my RAM!&rdquo;</em> Actually, unused RAM is wasted RAM.
          Whenever Linux reads a file from disk, it keeps a copy in spare RAM called the{' '}
          <strong>Page Cache</strong> — just like leaving reference books open on your desk so you
          don&apos;t have to walk back to the library (disk) 200× slower next time. The instant an
          application asks for real memory, Linux sweeps those clean Page Cache pages off the desk
          in microseconds! That&apos;s why <strong><code>available</code></strong> (Free +
          Reclaimable Page Cache) — never <code>free</code> — tells you how much headroom you really
          have.
        </Callout>

        <p>
          Play with the 16 GB server below: fill up the Page Cache by reading a 4 GB file, watch{' '}
          <code>free</code> plunge while <code>available</code> stays rock-solid, allocate app
          memory to watch Page Cache gracefully step aside, and finally trigger a memory leak to see
          the <strong>Linux OOM Killer</strong> compute <code>oom_score</code> and terminate the
          worst offender with <strong>Exit Code 137</strong>!
        </p>

        <MemoryOomLab />

        <Callout type="takeaway" title="Memorize Exit Code 137 & Protect Critical Databases">
          Whenever Docker, Kubernetes, or systemd reports <strong>Exit Code 137</strong>, decode it
          instantly: <code>128 + 9 = 137</code> — the process received <code>SIGKILL (9)</code>,
          almost always from the Linux OOM Killer. You can nudge the OOM Killer away from critical
          daemons (like PostgreSQL or <code>sshd</code>) by setting a negative{' '}
          <code>oom_score_adj</code> (e.g., <code>-500</code> or <code>-1000</code> in systemd&apos;s{' '}
          <code>OOMScoreAdjust=</code>).
        </Callout>

        <CodeBlock
          filename="terminal — inspecting real memory headroom & OOM logs"
          code={`# Check memory — ALWAYS look at the "available" column, NOT "free"!
free -h

# Inspect detailed kernel memory counters (MemAvailable, Cached, Dirty, SwapCached)
grep -E "MemTotal|MemFree|MemAvailable|^Cached:|SwapTotal|SwapFree" /proc/meminfo

# Check if the kernel OOM Killer terminated anything recently
dmesg -T | grep -i -E "oom|out of memory|killed process"

# Inspect a process's live OOM score (0 = immune, 1000 = first to die)
cat /proc/889/oom_score
cat /proc/889/oom_score_adj`}
        />
      </ChapterSection>

      {/* ================= CHAPTER 05 ================= */}
      <ChapterSection
        id="cpu-scheduler-load-average"
        number="05"
        title="CPU Scheduler, Run Queues & Load Average Decoded"
        subtitle="What `load average: 4.12, 3.85, 2.90` actually measures — why it is NOT CPU percentage, and how slow disks secretly inflate it."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          When a server feels sluggish, the very first command most engineers run is{' '}
          <code>uptime</code> or <code>top</code> — and they stare at three mysterious numbers:{' '}
          <code>load average: 4.12, 3.85, 2.90</code> (the exponentially damped averages over the
          last <strong>1 minute</strong>, <strong>5 minutes</strong>, and <strong>15 minutes</strong>).
        </p>
        <p>
          Here is the golden rule: <strong>Load Average is NOT CPU percentage.</strong> On Linux,
          Load Average is the average number of processes either{' '}
          <strong>running/waiting for a CPU core (<code>R</code> state)</strong> <em>PLUS</em>{' '}
          processes <strong>blocked in Uninterruptible Disk I/O (<code>D</code> state)</strong>.
          Because it&apos;s a raw count of demanding tasks, a Load Average of <code>4.00</code> is
          meaningless until you divide it by your number of CPU cores!
        </p>

        <Callout type="analogy" title="Highway Toll Booths: Cores Are Lanes, Load Is Total Cars">
          Imagine CPU cores are open <strong>highway toll booths</strong>. If you have{' '}
          <strong>8 booths</strong> and a load of <strong>4.0</strong> (4 cars), half your booths
          are completely empty — traffic flies through at full speed. With <strong>4 booths</strong>{' '}
          and load <strong>4.0</strong>, every booth is 100% busy with zero queue yet. With{' '}
          <strong>2 booths</strong> and load <strong>4.0</strong>, 2 cars are being served and 2
          cars are stuck honking in the Run Queue! And on Linux, cars stalled with a broken credit
          card reader waiting on disk (<code>D</code> state) <em>also</em> count toward that load
          number!
        </Callout>

        <p>
          Adjust the CPU cores, CPU-bound tasks, and Disk-blocked (<code>D</code> state) tasks below.
          Try clicking the <strong>&ldquo;Low CPU %, High Load! (Disk Storm)&rdquo;</strong> preset
          to see one of the most infamous production mysteries in Linux:
        </p>

        <CpuLoadAverageLab />

        <CodeBlock
          filename="terminal — separating CPU saturation from Disk I/O wait"
          code={`# 1. Check 1m, 5m, 15m load averages AND how many CPU cores exist
uptime && nproc

# 2. Check per-core CPU breakdown (%usr, %sys, %iowait, %idle) every 1 second
mpstat -P ALL 1

# 3. Watch runnable queue (r) vs blocked disk queue (b) and iowait (wa) live
vmstat 1

# 4. Identify which exact PIDs are causing heavy Disk I/O
pidstat -d 1`}
        />
      </ChapterSection>

      {/* ================= CHAPTER 06 ================= */}
      <ChapterSection
        id="namespaces-cgroups"
        number="06"
        title="Namespaces & cgroups v2 — How Containers Really Work"
        subtitle="There is no 'container' object in the Linux kernel. Docker and Kubernetes simply wrap normal Linux processes in two kernel primitives."
        difficulty="Advanced"
        readTime="6 min"
      >
        <p>
          If you have ever wondered how Docker or Kubernetes starts a &ldquo;container&rdquo; in 80
          milliseconds with nearly zero memory overhead — unlike a Virtual Machine that boots an
          entire guest OS kernel — the secret lives right here inside Linux.
        </p>
        <p>
          To the Linux kernel, a container is <strong>just an ordinary Linux process</strong>{' '}
          running on the shared host kernel, dressed up with two built-in kernel features:{' '}
          <strong>Namespaces</strong> (which restrict what the process can <em>see</em>) and{' '}
          <strong>cgroups v2</strong> (which restrict how much CPU, RAM, and I/O the process can{' '}
          <em>use</em>).
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'PID Namespace',
              badge: 'CLONE_NEWPID',
              description:
                'Gives the process its own private Process ID numbering starting at PID 1, hiding all host processes inside /proc.',
            },
            {
              title: 'NET Namespace',
              badge: 'CLONE_NEWNET',
              description:
                'Provides an isolated loopback interface, virtual Ethernet pair (veth), private IP address, iptables, and port table.',
            },
            {
              title: 'MNT Namespace',
              badge: 'CLONE_NEWNS',
              description:
                'Isolates filesystem mount points so pivot_root can swap / to an OverlayFS container image, hiding the host OS files.',
            },
            {
              title: 'cgroups v2 · cpu.max',
              badge: 'CPU Quota',
              description:
                'Enforces CPU bandwidth limits (e.g., 50000 100000 = 50% of 1 core), throttling noisy neighbors cleanly without killing them.',
            },
            {
              title: 'cgroups v2 · memory.max',
              badge: 'RAM Ceiling',
              description:
                'Sets a hard RAM wall for the process group. Crossing it triggers a cgroup-scoped OOMKill (137) while keeping the host intact.',
            },
            {
              title: 'UTS, IPC & USER NS',
              badge: 'Extra Isolation',
              description:
                'Isolates hostname (UTS), shared memory segments (IPC), and maps container root UID 0 to an unprivileged host UID (USER).',
            },
          ]}
        />

        <p>
          Build a Linux container from scratch below! Start with an ordinary host process (Host PID{' '}
          <code>4821</code>), flip on each Linux kernel primitive one by one, and fire the{' '}
          <strong>CPU + RAM Stress Test</strong> to watch <code>cgroups v2</code> throttle CPU and
          contain an OOM crash without hurting the host:
        </p>

        <ContainerPrimitivesLab />

        <CodeBlock
          filename="terminal — inspecting namespaces & cgroups v2 directly on Linux"
          code={`# List every active Linux namespace on a host (including Docker/K8s containers!)
sudo lsns

# Launch a mini-container manually using raw Linux unshare (no Docker required!)
sudo unshare --pid --fork --mount-proc --uts --net /bin/sh

# Inspect a container or systemd service's live cgroups v2 limits & throttling
cat /sys/fs/cgroup/system.slice/node-api.service/cpu.max       # e.g. 50000 100000
cat /sys/fs/cgroup/system.slice/node-api.service/cpu.stat      # nr_throttled count!
cat /sys/fs/cgroup/system.slice/node-api.service/memory.current
cat /sys/fs/cgroup/system.slice/node-api.service/memory.max`}
        />

        {onNavigateSite && (
          <Callout type="tip" title="Want to go deeper into Containers & Orchestration?">
            Now that you&apos;ve seen the raw Linux Namespaces and cgroups v2 powering every
            container, explore{' '}
            <button
              type="button"
              onClick={() => onNavigateSite('docker')}
              className="font-bold underline text-amber-700 dark:text-amber-300 cursor-pointer"
            >
              UnpackDocker
            </button>{' '}
            for OverlayFS image layers &amp; bridge networking, or{' '}
            <button
              type="button"
              onClick={() => onNavigateSite('kubernetes')}
              className="font-bold underline text-amber-700 dark:text-amber-300 cursor-pointer"
            >
              UnpackKubernetes
            </button>{' '}
            for cluster-wide scheduling and Pod QoS limits!
          </Callout>
        )}
      </ChapterSection>

      {/* ================= CHAPTER 07 ================= */}
      <ChapterSection
        id="systemd-ebpf-debugging"
        number="07"
        title="systemd, eBPF & Production Debugging Playbook"
        subtitle="Running resilient services with systemd & journalctl, observing the kernel safely with eBPF, and triaging any Linux outage in 60 seconds."
        difficulty="Advanced"
        readTime="6 min"
      >
        <p>
          In production, you rarely launch servers by hand in a shell. <strong><code>systemd</code></strong>{' '}
          (<code>PID 1</code>) acts as the service supervisor on modern Linux distributions: it
          starts daemons in dependency order, places every service inside its own{' '}
          <strong>cgroup v2 slice</strong> automatically (so you can declare <code>MemoryMax=512M</code>{' '}
          or <code>CPUQuota=80%</code> directly in a unit file), restarts crashed processes, and
          captures every byte of stdout/stderr in structured binary logs queried with{' '}
          <code>journalctl</code>.
        </p>

        <DeepDive title="eBPF: Running Safe, Zero-Overhead Programs Inside the Linux Kernel">
          <p>
            Historically, if you wanted to add deep observability, custom packet filtering, or
            syscall security monitoring inside the Linux kernel, you had two bad choices: wait years
            for a kernel patch, or load a C kernel module (where a single null-pointer bug caused a
            full Kernel Panic and crashed the whole server!).
          </p>
          <p>
            <strong>eBPF (extended Berkeley Packet Filter)</strong> changed Linux forever. It lets
            you attach tiny sandboxed bytecode programs to kernel hooks (syscalls, tracepoints,
            kprobes, network sockets). Before running a single instruction, the kernel&apos;s{' '}
            <strong>eBPF Verifier</strong> mathematically proves that your program cannot loop
            forever, cannot dereference invalid memory, and cannot crash the kernel — then
            JIT-compiles it to native machine speed. Today eBPF powers <strong>Cilium</strong>{' '}
            (Kubernetes networking), <strong>Falco</strong> (runtime security),{' '}
            <strong>bpftrace</strong>, and continuous zero-overhead production profilers.
          </p>
        </DeepDive>

        <p>
          When an alert wakes you up at 3 AM, don&apos;t guess blindly. Follow Brendan Gregg&apos;s{' '}
          <strong>USE Method</strong> — for every resource (CPU, Memory, Disk, Network), check{' '}
          <strong>Utilization</strong>, <strong>Saturation</strong>, and <strong>Errors</strong>.
          Click any real-world production symptom below to inspect the exact command, output, and
          root cause:
        </p>

        <ProductionTriageWorkbench />

        <CodeBlock
          tabs={[
            {
              label: '60-Second USE Checklist',
              code: `# Run these 6 commands in order on any sick Linux server:
uptime                  # 1. Load averages (1m, 5m, 15m) vs nproc
dmesg -T | tail -n 30   # 2. Kernel errors, OOM kills, hardware/disk faults
vmstat 1 5              # 3. Run queue (r), blocked I/O (b), swap (si/so), CPU %
mpstat -P ALL 1 3       # 4. Per-core CPU imbalance (single-threaded bottleneck?)
iostat -xz 1 3          # 5. Disk latency (await), queue depth (aqu-sz), %util
free -h                 # 6. Real MemAvailable & Page Cache health`,
            },
            {
              label: 'systemd & journalctl',
              code: `# Example hardened /etc/systemd/system/node-api.service
[Unit]
Description=Production Node API
After=network-online.target

[Service]
User=appuser
ExecStart=/usr/bin/node /opt/app/server.js
Restart=on-failure
RestartSec=3
MemoryMax=512M
CPUQuota=150%
OOMScoreAdjust=-200

# Live logs & crash history for the service
journalctl -u node-api -f --since "15 min ago"
systemctl status node-api`,
            },
            {
              label: 'Networking (ss & lsof)',
              code: `# List all listening TCP/UDP ports with owning PID & binary name
sudo ss -tulpn

# Count TCP connection states (spot TIME_WAIT or CLOSE_WAIT leaks!)
ss -tan | awk 'NR>1 {print $1}' | sort | uniq -c | sort -rn

# See every open socket & file descriptor held by PID 889
sudo lsof -p 889

# Find which process is listening on port 5432
sudo lsof -i :5432`,
            },
          ]}
        />

        <QuickCheck
          question="On a 4-core Linux server, `uptime` shows `load average: 9.80, 8.40, 6.10`, yet `mpstat` reports CPU is 88% idle and `free -h` shows 10 GB available. What is the MOST likely culprit?"
          options={[
            'The server needs twice as many CPU cores immediately.',
            'Linux Page Cache is leaking memory and starving processes.',
            'Several processes are blocked in Uninterruptible Disk/NFS I/O (D state), which Linux includes in Load Average even when CPU is idle.',
            'Too many Zombie (Z) processes are burning CPU cycles.',
          ]}
          correctIndex={2}
          explanation="On Linux, Load Average counts both CPU-runnable (R) AND uninterruptible I/O-blocked (D) tasks. High load combined with high CPU idle % is the classic signature of a Disk or NFS storage bottleneck — verify immediately with `vmstat 1` (check column `b` and `wa`) and `iostat -xz 1`!"
        />
      </ChapterSection>
    </SiteLayout>
  );
}
