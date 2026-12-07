import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Stethoscope, Terminal } from 'lucide-react';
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
    <div
      data-interactive-lab="true"
      className="my-10 overflow-hidden rounded-3xl award-stage"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-5 sm:px-7 py-4">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            Interactive Production Incident Triage Playbook
          </span>
        </div>
        <span className="font-mono text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
          USE Method
        </span>
      </div>

      <div className="p-5 sm:p-7 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {TRIAGE_SCENARIOS.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${
                  active
                    ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 ring-2 ring-amber-500/20'
                    : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/50 hover:border-zinc-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1">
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
          <div className="rounded-xl border border-slate-800 bg-[#14161c] p-3.5 text-slate-200">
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
        subtitle="Linux protects hardware behind CPU privilege rings—apps cross the wall via system calls."
        difficulty="Beginner"
        readTime="6 min"
      >
        <KeyPoints
          title="Two Guarded Worlds"
          points={[
            {
              lead: 'Hardware enforces walls.',
              text: 'Your CPU splits execution into unprivileged User Space (Ring 3) and Kernel Space (Ring 0).',
            },
            {
              lead: 'Apps stay sandboxed.',
              text: 'If a User Space process crashes, the kernel kills only that process without hurting others.',
            },
            {
              lead: 'Syscalls cross safely.',
              text: 'Programs invoke syscalls like openat, read, and socket to request kernel hardware access.',
            },
            {
              lead: 'Trace any binary.',
              text: 'Run strace on any live process to watch every file open and network call.',
            },
          ]}
        />

        <SyscallCrossingLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'User Space (Ring 3)',
              badge: 'Unprivileged',
              description:
                'Runs everyday apps safely; a segfault kills only that single isolated process.',
            },
            {
              title: 'System Calls',
              badge: '~450 APIs',
              description:
                'The narrow, audited gateway apps call via libc for files, memory, and sockets.',
            },
            {
              title: 'Kernel Space (Ring 0)',
              badge: 'Full Hardware',
              description:
                'Runs the scheduler, virtual memory, filesystem, networking stack, and hardware drivers directly.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: Dining Room vs. Commercial Kitchen">
          User Space is the dining room and Kernel Space is the commercial kitchen with high-power
          equipment. Guests never walk behind the counter—they pass formal orders through the
          syscall service window.
        </Callout>

        <CodeBlock
          filename="terminal — tracing syscalls with strace"
          code={`# Trace file I/O syscalls made by a command
strace -e trace=openat,read,write cat /etc/hosts
# Print a syscall latency summary for PID 889
sudo strace -c -p 889
# Spot missing config files (ENOENT) on startup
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
          explanation="Even compiled C or Rust binaries run in unprivileged Ring 3. CPU hardware traps direct device instructions, forcing every app through the syscall gate so permissions and isolation hold."
        />
      </ChapterSection>

      {/* ================= CHAPTER 02 ================= */}
      <ChapterSection
        id="processes-trees-signals"
        number="02"
        title="Processes, Trees, States & Signals"
        subtitle="Every running process descends from PID 1, moves through kernel states, and responds to signals."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="Process Lifecycle"
          points={[
            {
              lead: 'One family tree.',
              text: 'The kernel launches PID 1 (systemd), and every other process descends from it.',
            },
            {
              lead: 'Five kernel states.',
              text: 'Processes sit in Running (R), Sleep (S), Disk Wait (D), Zombie (Z), or Stopped (T).',
            },
            {
              lead: 'Graceful beats ruthless.',
              text: 'Send SIGTERM (15) to drain traffic cleanly; save SIGKILL (9) for truly wedged processes.',
            },
            {
              lead: 'D-state ignores kill.',
              text: 'Processes stuck in kernel disk I/O ignore SIGKILL until the underlying storage responds.',
            },
          ]}
        />

        <ProcessTreeLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'R — Running / Runnable',
              badge: 'Active',
              description:
                'Executing on a CPU core right now or waiting in the Run Queue.',
            },
            {
              title: 'S — Interruptible Sleep',
              badge: 'Waiting',
              description:
                'Idle at 0% CPU while awaiting network packets, timers, or signals.',
            },
            {
              title: 'D — Uninterruptible Sleep',
              badge: 'Kernel I/O',
              description:
                'Blocked inside kernel storage I/O; ignores all signals—even kill -9—until finished.',
            },
            {
              title: 'Z — Zombie (<defunct>)',
              badge: 'Unreaped',
              description:
                'Finished and freed RAM, keeping only a PID entry until its parent calls wait().',
            },
            {
              title: 'SIGTERM (Signal 15)',
              badge: 'Graceful',
              description:
                'Polite shutdown request letting apps finish requests, close DB pools, and flush logs.',
            },
            {
              title: 'SIGKILL (Signal 9)',
              badge: 'Instant',
              description:
                'Handled directly by the kernel; kills immediately with no chance to clean up.',
            },
          ]}
        />

        <DeepDive title="How fork() + exec() Uses Copy-on-Write (CoW)">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>
                <code>fork()</code> clones fast:
              </strong>{' '}
              Creates a twin child process in microseconds by copying tiny page tables rather than
              gigabytes of RAM.
            </li>
            <li>
              <strong>Copy-on-Write (CoW):</strong> Shared physical pages stay Read-Only and
              duplicate 4 KB at a time only if either process writes.
            </li>
            <li>
              <strong>
                <code>execve()</code> swaps binaries:
              </strong>{' '}
              Loads the new program image while keeping the same PID and open stdin/stdout pipes.
            </li>
          </ul>
        </DeepDive>

        <DeepDive title="Why Even kill -9 Cannot Kill a D-State Process">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Signal boundary:</strong> Linux delivers pending signals only when a process
              returns from Kernel Space to User Space.
            </li>
            <li>
              <strong>Kernel lock safety:</strong> A <code>D</code>-state task holds driver locks
              (like hung NFS or a failing disk); killing it mid-syscall would corrupt kernel memory.
            </li>
            <li>
              <strong>Queued delivery:</strong> <code>SIGKILL</code> stays queued and fires the
              instant I/O times out, the mount clears, or the host reboots.
            </li>
          </ul>
        </DeepDive>

        <CodeBlock
          filename="terminal — inspecting processes & signals"
          code={`ps auxf                                        # Full process family tree
ps -eo pid,ppid,stat,comm | awk '$3 ~ /^[ZD]/' # Find Zombie (Z) & Disk-Wait (D) tasks
kill -15 702                                   # SIGTERM: graceful connection drain
kill -HUP 410                                  # SIGHUP: reload nginx config live
kill -9 702                                    # SIGKILL: emergency kernel termination`}
        />
      </ChapterSection>

      {/* ================= CHAPTER 03 ================= */}
      <ChapterSection
        id="filesystem-inodes-chmod"
        number="03"
        title="Filesystem, Inodes & chmod Permissions"
        subtitle="Filenames are just pointers to Inodes—understanding links and chmod bits prevents classic outages."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="Files, Inodes & Permissions"
          points={[
            {
              lead: 'Everything is a file.',
              text: 'Documents, disks, sockets, and live kernel RAM stats all share one tree under /.',
            },
            {
              lead: 'Inodes hold data.',
              text: 'Directories map names to Inode numbers; the Inode stores permissions, ownership, and disk blocks.',
            },
            {
              lead: 'Hard links share Inodes.',
              text: 'Deleting one name leaves hard links intact, while symlinks break with ENOENT.',
            },
            {
              lead: 'Bits sum to octal.',
              text: 'Add read (4), write (2), and execute (1) for Owner, Group, and Others.',
            },
          ]}
        />

        <ChmodInodeLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '/proc',
              badge: 'Virtual Kernel FS',
              description:
                'Live window into kernel RAM exposing /proc/cpuinfo, /proc/meminfo, and per-PID stats.',
            },
            {
              title: '/dev',
              badge: 'Hardware Devices',
              description:
                'Device nodes for SSDs (/dev/nvme0n1), /dev/null discard sink, and /dev/urandom.',
            },
            {
              title: '/etc & /var',
              badge: 'Config & Data',
              description:
                '/etc stores system configuration files; /var holds changing runtime logs and databases.',
            },
          ]}
        />

        <Callout type="warning" title="Gotcha: Deleting a Huge Log May Free Zero Bytes">
          Linux frees disk blocks only when link count hits 0 AND no process holds the file open.
          Find open-but-deleted logs instantly with <code>sudo lsof +L1</code>.
        </Callout>

        <CodeBlock
          filename="terminal — inodes, links & permissions"
          code={`ls -li app.log app-hard.log app-sym.log   # Compare inode numbers & link counts
ln app.log app-hard.log                   # Hard link: same inode (refcount 1 -> 2)
ln -s app.log app-sym.log                 # Symlink: points to path string "app.log"
chmod 600 ~/.ssh/id_ed25519               # Lock SSH key to owner read/write only
sudo lsof +L1                             # Spot deleted files still held open`}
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
          explanation="Because `rm` calls `unlink()` on one directory entry, Inode #4821's refcount drops from 2 to 1—keeping data intact for `backup.log`, while `latest.log` points to the missing path 'app.log' (ENOENT)."
        />
      </ChapterSection>

      {/* ================= CHAPTER 04 ================= */}
      <ChapterSection
        id="virtual-memory-oom"
        number="04"
        title="Virtual Memory, Page Cache & The OOM Killer"
        subtitle="Linux didn't eat your RAM—learn available memory, Page Cache, and Exit Code 137."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <KeyPoints
          title="How Linux Uses RAM"
          points={[
            {
              lead: 'Pages virtualize RAM.',
              text: 'The CPU MMU maps each process’s virtual 4 KB pages onto scattered physical frames.',
            },
            {
              lead: 'RSS beats VSZ.',
              text: 'VSZ counts reserved address space; RSS measures actual physical RAM loaded right now.',
            },
            {
              lead: 'Page Cache speeds disk.',
              text: 'Linux caches disk reads in spare RAM and reclaims it instantly when apps need memory.',
            },
            {
              lead: 'OOM sends 137.',
              text: 'When memory truly runs out, the OOM Killer sends SIGKILL (128 + 9 = 137).',
            },
          ]}
        />

        <MemoryOomLab />

        <Callout type="analogy" title="Analogy: Reference Books Left Open on Your Desk">
          Spare RAM acts like open reference books (Page Cache) so Linux avoids slow disk trips.
          Always read <code>available</code> in <code>free -h</code>—never <code>free</code>—to see
          true memory headroom.
        </Callout>

        <Callout type="takeaway" title="Protect Databases From Exit Code 137">
          Exit Code 137 means <code>SIGKILL (128 + 9)</code>, almost always from the OOM Killer.
          Shield Postgres or <code>sshd</code> with a negative <code>OOMScoreAdjust=</code> (like{' '}
          <code>-500</code>) in systemd.
        </Callout>

        <CodeBlock
          filename="terminal — memory headroom & OOM logs"
          code={`free -h                                         # Always check "available", not "free"
grep -E "MemTotal|MemAvailable|^Cached:" /proc/meminfo
dmesg -T | grep -i -E "oom|killed process"      # Confirm kernel OOM kills
cat /proc/889/oom_score /proc/889/oom_score_adj # Inspect process OOM priority`}
        />
      </ChapterSection>

      {/* ================= CHAPTER 05 ================= */}
      <ChapterSection
        id="cpu-scheduler-load-average"
        number="05"
        title="CPU Scheduler, Run Queues & Load Average Decoded"
        subtitle="Load Average counts CPU demand plus stuck disk I/O—never mistake it for CPU percentage."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Reading Load Average"
          points={[
            {
              lead: 'Three rolling windows.',
              text: 'uptime prints exponentially damped load averages over the past 1, 5, and 15 minutes.',
            },
            {
              lead: 'Not CPU percentage.',
              text: 'Load counts runnable CPU tasks (R) plus processes blocked on uninterruptible disk I/O (D).',
            },
            {
              lead: 'Divide by cores.',
              text: 'A load of 4.0 is effortless on 8 cores, yet severely overloaded on 2 cores.',
            },
            {
              lead: 'Disk storms fool you.',
              text: 'High load with 85% idle CPU points directly to saturated storage or hung NFS mounts.',
            },
          ]}
        />

        <CpuLoadAverageLab />

        <Callout type="analogy" title="Analogy: Highway Toll Booths">
          CPU cores are open toll booths and load is the number of cars. Four cars breeze through
          eight booths, queue behind two booths, and stalled disk-wait cars count in the total too.
        </Callout>

        <CodeBlock
          filename="terminal — CPU saturation vs. Disk I/O wait"
          code={`uptime && nproc   # Compare 1m/5m/15m load against total CPU cores
mpstat -P ALL 1   # Per-core %usr, %sys, %iowait, and %idle breakdown
vmstat 1          # Compare runnable queue (r) vs blocked I/O (b) & wa
pidstat -d 1      # Identify exact PIDs hammering disk reads/writes`}
        />
      </ChapterSection>

      {/* ================= CHAPTER 06 ================= */}
      <ChapterSection
        id="namespaces-cgroups"
        number="06"
        title="Namespaces & cgroups v2 — How Containers Really Work"
        subtitle="Containers aren't mini VMs—they're ordinary Linux processes wrapped in Namespaces and cgroups v2."
        difficulty="Advanced"
        readTime="6 min"
      >
        <KeyPoints
          title="Container Internals"
          points={[
            {
              lead: 'No container object.',
              text: 'To Linux, every Docker or Kubernetes container is a regular process sharing the host kernel.',
            },
            {
              lead: 'Namespaces limit visibility.',
              text: 'PID, NET, and MNT namespaces hide host processes, sockets, and files from the container.',
            },
            {
              lead: 'cgroups cap resources.',
              text: 'cgroups v2 enforces strict cpu.max quotas and memory.max ceilings to stop noisy neighbors.',
            },
            {
              lead: 'Scoped OOM containment.',
              text: 'Exceeding memory.max triggers Exit Code 137 inside that cgroup while keeping the host healthy.',
            },
          ]}
        />

        <ContainerPrimitivesLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'PID Namespace',
              badge: 'CLONE_NEWPID',
              description:
                'Gives the container its own PID 1 tree, hiding every host process.',
            },
            {
              title: 'NET Namespace',
              badge: 'CLONE_NEWNET',
              description:
                'Isolates loopback, virtual Ethernet pairs, IP addresses, iptables, and port tables.',
            },
            {
              title: 'MNT Namespace',
              badge: 'CLONE_NEWNS',
              description:
                'Swaps root / via pivot_root to an OverlayFS image, hiding host files.',
            },
            {
              title: 'cgroups v2 · cpu.max',
              badge: 'CPU Quota',
              description:
                'Throttles CPU bandwidth cleanly (e.g., 50000 100000 = 50% of one core).',
            },
            {
              title: 'cgroups v2 · memory.max',
              badge: 'RAM Ceiling',
              description:
                'Hard RAM limit triggering cgroup-scoped OOMKill (137) without harming the host.',
            },
            {
              title: 'UTS, IPC & USER NS',
              badge: 'Extra Isolation',
              description:
                'Isolates hostname, shared memory, and maps container root to unprivileged host UIDs.',
            },
          ]}
        />

        <CodeBlock
          filename="terminal — raw namespaces & cgroups v2"
          code={`sudo lsns                                                       # List active namespaces
sudo unshare --pid --fork --mount-proc --uts --net /bin/sh      # DIY mini-container
cat /sys/fs/cgroup/system.slice/node-api.service/cpu.max        # Live CPU quota
cat /sys/fs/cgroup/system.slice/node-api.service/cpu.stat       # Throttling counter
cat /sys/fs/cgroup/system.slice/node-api.service/memory.current # Current RAM usage
cat /sys/fs/cgroup/system.slice/node-api.service/memory.max     # Hard RAM ceiling`}
        />

        {onNavigateSite && (
          <Callout type="tip" title="Go Deeper Into Containers & Orchestration">
            Explore{' '}
            <button
              type="button"
              onClick={() => onNavigateSite('docker')}
              className="font-bold underline text-amber-700 dark:text-amber-300 cursor-pointer"
            >
              UnpackDocker
            </button>{' '}
            for OverlayFS layers &amp; bridge networking, or{' '}
            <button
              type="button"
              onClick={() => onNavigateSite('kubernetes')}
              className="font-bold underline text-amber-700 dark:text-amber-300 cursor-pointer"
            >
              UnpackKubernetes
            </button>{' '}
            for cluster scheduling and Pod QoS limits.
          </Callout>
        )}
      </ChapterSection>

      {/* ================= CHAPTER 07 ================= */}
      <ChapterSection
        id="systemd-ebpf-debugging"
        number="07"
        title="systemd, eBPF & Production Debugging Playbook"
        subtitle="Supervise services with systemd, observe safely via eBPF, and triage any outage in 60 seconds."
        difficulty="Advanced"
        readTime="6 min"
      >
        <KeyPoints
          title="Production Mastery"
          points={[
            {
              lead: 'systemd supervises everything.',
              text: 'PID 1 starts daemons in order, restarts crashes, and isolates each in a cgroup slice.',
            },
            {
              lead: 'Declarative cgroup limits.',
              text: 'Set MemoryMax=, CPUQuota=, and OOMScoreAdjust= right inside your systemd unit file.',
            },
            {
              lead: 'eBPF observes safely.',
              text: 'Sandboxed kernel bytecode verified before JIT execution powers Cilium, Falco, and live profilers.',
            },
            {
              lead: 'Use the USE Method.',
              text: 'For CPU, Memory, Disk, and Network, inspect Utilization, Saturation, and Errors in order.',
            },
          ]}
        />

        <ProductionTriageWorkbench />

        <DeepDive title="How eBPF Runs Safe Programs Inside the Kernel">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>No kernel panics:</strong> Unlike raw C kernel modules, a bug cannot crash
              the host server.
            </li>
            <li>
              <strong>Strict kernel verifier:</strong> Proves bytecode terminates safely with valid
              memory bounds before JIT-compiling to native speed.
            </li>
            <li>
              <strong>Production ecosystem:</strong> Attaches to syscalls, tracepoints, and sockets
              to power <strong>Cilium</strong>, <strong>Falco</strong>, <strong>bpftrace</strong>,
              and continuous profilers.
            </li>
          </ul>
        </DeepDive>

        <CodeBlock
          tabs={[
            {
              label: '60-Second USE Checklist',
              code: `uptime                  # 1. Load averages vs nproc
dmesg -T | tail -n 20   # 2. Kernel errors, OOM kills, disk faults
vmstat 1 5              # 3. Run queue (r), blocked I/O (b), swap
mpstat -P ALL 1 3       # 4. Per-core CPU imbalance
iostat -xz 1 3          # 5. Disk await latency & %util
free -h                 # 6. Real MemAvailable headroom`,
            },
            {
              label: 'systemd & journalctl',
              code: `[Service]
User=appuser
ExecStart=/usr/bin/node /opt/app/server.js
Restart=on-failure
MemoryMax=512M
CPUQuota=150%
OOMScoreAdjust=-200
# Logs: journalctl -u node-api -f --since "15 min ago"`,
            },
            {
              label: 'Networking (ss & lsof)',
              code: `sudo ss -tulpn                                               # Listening ports + PIDs
ss -tan | awk 'NR>1 {print $1}' | sort | uniq -c | sort -rn  # TCP state counts
sudo lsof -p 889                                             # Open sockets/FDs for PID
sudo lsof -i :5432                                           # Who owns port 5432?`,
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
          explanation="On Linux, Load Average counts both CPU-runnable (R) and uninterruptible I/O-blocked (D) tasks. High load with high CPU idle % signals a Disk or NFS bottleneck—verify with `vmstat 1` and `iostat -xz 1`."
        />
      </ChapterSection>
    </SiteLayout>
  );
}
