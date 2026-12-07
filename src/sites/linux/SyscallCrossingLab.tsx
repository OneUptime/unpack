import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  HardDrive,
  Layers,
  Network,
  Pause,
  Play,
  Shield,
  SkipForward,
  Terminal,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type SyscallId = 'read' | 'fork' | 'socket' | 'mmap';

interface SyscallSpec {
  id: SyscallId;
  label: string;
  cCall: string;
  syscallNum: string;
  subsystem: 'VFS' | 'Scheduler' | 'Network Stack' | 'MMU / VM';
  hardware: 'NVMe Disk' | 'CPU & RAM' | 'NIC (eth0)' | 'RAM / TLB';
  registers: { rax: string; rdi: string; rsi: string; rdx: string };
  returnRax: string;
  latency: string;
  straceLine: string;
  stepNarratives: {
    step: number;
    phase: string;
    ring: 'Ring 3 (User)' | 'Ring 3 → 0 (Trap)' | 'Ring 0 (Kernel)' | 'Hardware' | 'Ring 0 → 3 (sysret)';
    layerIndex: number; // 0=User, 1=Trap, 2=Kernel, 3=Hardware
    direction: 'down' | 'up' | 'idle';
    summary: string;
  }[];
}

const SYSCALLS: Record<SyscallId, SyscallSpec> = {
  read: {
    id: 'read',
    label: 'read("file.txt")',
    cCall: 'read(3, buf, 4096)',
    syscallNum: 'SYS_read (#0)',
    subsystem: 'VFS',
    hardware: 'NVMe Disk',
    registers: { rax: '0 (read)', rdi: '3 (fd)', rsi: '0x7ffd..buf', rdx: '4096' },
    returnRax: '28 (bytes read)',
    latency: '~0.4 µs (Page Cache) / ~95 µs (NVMe)',
    straceLine: 'read(3, "hello from unpacklinux!\\n...", 4096) = 28',
    stepNarratives: [
      {
        step: 1,
        phase: '1. User Space Call (libc)',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'down',
        summary:
          'Your app calls read(3, buf, 4096). User Space cannot touch disks directly, so glibc loads syscall #0 into CPU register RAX and file descriptor 3 into RDI.',
      },
      {
        step: 2,
        phase: '2. CPU Privilege Trap (syscall)',
        ring: 'Ring 3 → 0 (Trap)',
        layerIndex: 1,
        direction: 'down',
        summary:
          'The x86-64 `syscall` instruction flips the CPU from unprivileged Ring 3 to privileged Ring 0, saves the instruction pointer, and jumps into the kernel entry gate.',
      },
      {
        step: 3,
        phase: '3. Kernel VFS & Permission Check',
        ring: 'Ring 0 (Kernel)',
        layerIndex: 2,
        direction: 'down',
        summary:
          'The Virtual File System (VFS) verifies process ownership of fd 3 (file.txt), checks file permissions, and looks up its data pages in the kernel Page Cache.',
      },
      {
        step: 4,
        phase: '4. Block Driver & NVMe Hardware',
        ring: 'Hardware',
        layerIndex: 3,
        direction: 'down',
        summary:
          'On a cache miss, the NVMe block driver issues a DMA read to the SSD controller and puts the process to sleep until the hardware interrupt signals data is ready.',
      },
      {
        step: 5,
        phase: '5. Copy to User & sysret',
        ring: 'Ring 0 → 3 (sysret)',
        layerIndex: 1,
        direction: 'up',
        summary:
          'Kernel safely copies the 28 bytes into user memory (copy_to_user), places return value 28 into RAX, and executes `sysret` to drop back to Ring 3.',
      },
      {
        step: 6,
        phase: '6. Resumed in User Space',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'up',
        summary:
          'read() returns 28. Your application now has the file contents in `buf` — without ever having direct access to disk hardware.',
      },
    ],
  },
  fork: {
    id: 'fork',
    label: 'fork()',
    cCall: 'clone(SIGCHLD, 0)',
    syscallNum: 'SYS_clone (#56)',
    subsystem: 'Scheduler',
    hardware: 'CPU & RAM',
    registers: { rax: '56 (clone)', rdi: 'SIGCHLD', rsi: '0x0 (stack)', rdx: 'NULL' },
    returnRax: '4912 (child PID)',
    latency: '~65 µs (Copy-on-Write)',
    straceLine: 'clone(child_stack=NULL, flags=CLONE_CHILD_CLEARTID|SIGCHLD) = 4912',
    stepNarratives: [
      {
        step: 1,
        phase: '1. User Space Call (fork)',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'down',
        summary:
          'A server (like nginx or bash) calls fork(). Modern glibc translates fork() into the Linux `clone` syscall (#56) in register RAX.',
      },
      {
        step: 2,
        phase: '2. CPU Privilege Trap (syscall)',
        ring: 'Ring 3 → 0 (Trap)',
        layerIndex: 1,
        direction: 'down',
        summary:
          'CPU elevates from Ring 3 to Ring 0. Only the kernel is allowed to create new task_struct entries and allocate Process IDs.',
      },
      {
        step: 3,
        phase: '3. Process Scheduler & Copy-on-Write',
        ring: 'Ring 0 (Kernel)',
        layerIndex: 2,
        direction: 'down',
        summary:
          'The kernel duplicates the parent’s task_struct, assigns PID 4912, and marks shared RAM pages Read-Only (Copy-on-Write) instead of copying gigabytes of memory.',
      },
      {
        step: 4,
        phase: '4. MMU Page Tables & Run Queue',
        ring: 'Hardware',
        layerIndex: 3,
        direction: 'down',
        summary:
          'Hardware MMU page table pointers are cloned and the new process is placed onto a CPU core’s run queue for scheduling.',
      },
      {
        step: 5,
        phase: '5. Dual Return (sysret)',
        ring: 'Ring 0 → 3 (sysret)',
        layerIndex: 1,
        direction: 'up',
        summary:
          'Here’s the classic Unix magic: `sysret` returns twice! The parent receives RAX = 4912 (child PID), while the brand-new child receives RAX = 0.',
      },
      {
        step: 6,
        phase: '6. Two Independent Processes',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'up',
        summary:
          'Both processes resume in User Space at the exact next instruction. The child typically calls execve() immediately to launch a new binary.',
      },
    ],
  },
  socket: {
    id: 'socket',
    label: 'socket() + connect()',
    cCall: 'connect(4, 93.184.216.34:443)',
    syscallNum: 'SYS_connect (#42)',
    subsystem: 'Network Stack',
    hardware: 'NIC (eth0)',
    registers: { rax: '42 (connect)', rdi: '4 (sockfd)', rsi: 'sockaddr_in', rdx: '16' },
    returnRax: '0 (connected)',
    latency: '~12 ms (TCP 3-way handshake)',
    straceLine: 'connect(4, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("93.184.216.34")}, 16) = 0',
    stepNarratives: [
      {
        step: 1,
        phase: '1. User Space Socket Request',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'down',
        summary:
          'After socket(AF_INET, SOCK_STREAM) gives back fd 4, your HTTP client calls connect() with the remote IP and port 443.',
      },
      {
        step: 2,
        phase: '2. CPU Privilege Trap (syscall)',
        ring: 'Ring 3 → 0 (Trap)',
        layerIndex: 1,
        direction: 'down',
        summary:
          'CPU traps into Ring 0. Applications cannot craft raw Ethernet frames or steal other apps’ ports without kernel authorization.',
      },
      {
        step: 3,
        phase: '3. Kernel TCP/IP Stack',
        ring: 'Ring 0 (Kernel)',
        layerIndex: 2,
        direction: 'down',
        summary:
          'The Linux TCP/IP stack picks an ephemeral local port, builds a TCP SYN segment, wraps it in an IPv4 packet, checks iptables/netfilter rules, and selects route eth0.',
      },
      {
        step: 4,
        phase: '4. Network Card (NIC) TX/RX',
        ring: 'Hardware',
        layerIndex: 3,
        direction: 'down',
        summary:
          'The NIC driver writes the frame into the TX ring buffer. SYN travels out over the wire; SYN-ACK returns and raises a hardware IRQ; kernel sends ACK.',
      },
      {
        step: 5,
        phase: '5. Socket ESTABLISHED & sysret',
        ring: 'Ring 0 → 3 (sysret)',
        layerIndex: 1,
        direction: 'up',
        summary:
          'TCP handshake completes! Kernel marks socket fd 4 as ESTABLISHED, wakes the sleeping process, sets RAX = 0, and returns to Ring 3.',
      },
      {
        step: 6,
        phase: '6. Ready for TLS & HTTP',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'up',
        summary:
          'connect() returns 0. Your app can now call write(4, ...) and read(4, ...) on fd 4 just like a regular file!',
      },
    ],
  },
  mmap: {
    id: 'mmap',
    label: 'mmap()',
    cCall: 'mmap(NULL, 65536, PROT_READ|WRITE)',
    syscallNum: 'SYS_mmap (#9)',
    subsystem: 'MMU / VM',
    hardware: 'RAM / TLB',
    registers: { rax: '9 (mmap)', rdi: '0 (hint)', rsi: '65536 (64KB)', rdx: 'PROT_RW' },
    returnRax: '0x7f9a40000000',
    latency: '~1.2 µs (lazy allocation)',
    straceLine: 'mmap(NULL, 65536, PROT_READ|PROT_WRITE, MAP_PRIVATE|MAP_ANONYMOUS, -1, 0) = 0x7f9a40000000',
    stepNarratives: [
      {
        step: 1,
        phase: '1. User Space Memory Allocation',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'down',
        summary:
          'Your runtime (glibc malloc, Node V8, or Go) needs 64 KB of fresh memory and invokes mmap() with READ|WRITE protection.',
      },
      {
        step: 2,
        phase: '2. CPU Privilege Trap (syscall)',
        ring: 'Ring 3 → 0 (Trap)',
        layerIndex: 1,
        direction: 'down',
        summary:
          'CPU traps into Ring 0. A Ring 3 process can never edit its own hardware page tables — otherwise it could read another process’s passwords in RAM!',
      },
      {
        step: 3,
        phase: '3. Kernel Virtual Memory Allocator',
        ring: 'Ring 0 (Kernel)',
        layerIndex: 2,
        direction: 'down',
        summary:
          'The kernel reserves a 64 KB Virtual Memory Area (VMA) in the process’s address space. Cleverly, it uses Demand Paging: physical RAM isn’t consumed until you actually touch the pages!',
      },
      {
        step: 4,
        phase: '4. MMU Page Table & TLB Prep',
        ring: 'Hardware',
        layerIndex: 3,
        direction: 'down',
        summary:
          'The Memory Management Unit (MMU) tracks virtual-to-physical mappings. When User Space first writes to 0x7f9a40000000, a minor page fault wires a physical 4 KB RAM frame.',
      },
      {
        step: 5,
        phase: '5. Return Virtual Address (sysret)',
        ring: 'Ring 0 → 3 (sysret)',
        layerIndex: 1,
        direction: 'up',
        summary:
          'Kernel places the new virtual starting address 0x7f9a40000000 in RAX and drops safely back to Ring 3.',
      },
      {
        step: 6,
        phase: '6. Memory Ready in User Space',
        ring: 'Ring 3 (User)',
        layerIndex: 0,
        direction: 'up',
        summary:
          'App receives pointer 0x7f9a40000000. VSZ increases by 64 KB immediately; RSS grows only as the app writes into those pages.',
      },
    ],
  },
};

const SUBSYSTEMS = [
  { id: 'VFS' as const, label: 'VFS & Page Cache', icon: HardDrive },
  { id: 'Scheduler' as const, label: 'Process Scheduler', icon: Cpu },
  { id: 'Network Stack' as const, label: 'TCP/IP Stack', icon: Network },
  { id: 'MMU / VM' as const, label: 'MMU / Virtual Mem', icon: Layers },
];

export function SyscallCrossingLab() {
  const [selectedId, setSelectedId] = useState<SyscallId>('read');
  const [stepIndex, setStepIndex] = useState<number>(0); // 0 = idle, 1..6 = steps
  const [playing, setPlaying] = useState<boolean>(false);
  const [straceHistory, setStraceHistory] = useState<string[]>([
    'openat(AT_FDCWD, "file.txt", O_RDONLY) = 3',
  ]);

  const spec = SYSCALLS[selectedId];
  const currentStep = stepIndex > 0 ? spec.stepNarratives[stepIndex - 1] : null;

  // Auto-advance timer when playing
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = prev + 1;
        if (next >= 6) {
          setPlaying(false);
          setStraceHistory((hist) => {
            const updated = [...hist, spec.straceLine];
            return updated.slice(-5);
          });
          return 6;
        }
        return next;
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [playing, stepIndex, spec.straceLine]);

  const handleSelectOp = (id: SyscallId) => {
    setPlaying(false);
    setSelectedId(id);
    setStepIndex(1);
    setPlaying(true);
  };

  const handleStep = () => {
    setPlaying(false);
    setStepIndex((prev) => {
      const next = prev >= 6 ? 1 : prev + 1;
      if (next === 6) {
        setStraceHistory((hist) => [...hist, spec.straceLine].slice(-5));
      }
      return next;
    });
  };

  const handlePlayToggle = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (stepIndex === 0 || stepIndex >= 6) {
        setStepIndex(1);
      }
      setPlaying(true);
    }
  };

  const handleReset = () => {
    setPlaying(false);
    setStepIndex(0);
    setStraceHistory(['openat(AT_FDCWD, "file.txt", O_RDONLY) = 3']);
  };

  // Packet Y coordinate in our 4-band visual (percentage of height)
  const packetPercent =
    currentStep === null
      ? 12
      : currentStep.layerIndex === 0
        ? 12
        : currentStep.layerIndex === 1
          ? 37
          : currentStep.layerIndex === 2
            ? 64
            : 89;

  const isReturning = currentStep?.direction === 'up';

  return (
    <InteractiveLab
      title="Syscall Privilege Crossing Animator"
      subtitle="Pick a real Linux operation and watch the CPU cross Ring 3 → Syscall Trap → Ring 0 Kernel → Hardware & back."
      badge="Lab 01 · Ring 3 ↔ Ring 0"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : stepIndex === 6 ? 'Replay' : 'Run'}
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Step {stepIndex}/6
          </button>
        </div>
      }
    >
      {/* Operation Selector Pills */}
      <div className="mb-5">
        <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Choose a real User-Space operation to trace:
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SYSCALLS) as SyscallId[]).map((id) => {
            const item = SYSCALLS[id];
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectOp(id)}
                className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300 shadow-xs ring-2 ring-amber-500/20'
                    : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-amber-500/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Animated 4-Layer Privilege Stack + Live Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 4-Layer Animated Privilege Stack */}
        <div className="lg:col-span-7 relative rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/80 p-4 overflow-hidden">
          {/* Vertical animated signal track on the left */}
          <div className="relative pl-10 space-y-3">
            {/* Rail line */}
            <div className="pointer-events-none absolute left-4 top-6 bottom-6 w-1 rounded-full bg-zinc-200 dark:bg-slate-800" />

            {/* Traveling Packet Orb */}
            <motion.div
              className="pointer-events-none absolute left-[7px] z-20 flex h-6 w-6 items-center justify-center rounded-full shadow-lg border-2 border-white dark:border-slate-950"
              animate={{
                top: `calc(${packetPercent}% - 12px)`,
                backgroundColor:
                  stepIndex === 0 ? '#94a3b8' : isReturning ? '#10b981' : '#f59e0b',
                scale: stepIndex > 0 ? [1, 1.15, 1] : 1,
              }}
              transition={{
                top: { type: 'spring', stiffness: 170, damping: 22 },
                scale: { duration: 0.7, repeat: playing ? Infinity : 0 },
              }}
            >
              {isReturning ? (
                <ArrowUp className="h-3.5 w-3.5 text-white" />
              ) : (
                <ArrowDown className="h-3.5 w-3.5 text-white" />
              )}
            </motion.div>

            {/* Layer 0: User Space (Ring 3) */}
            <div
              className={`rounded-xl border p-3.5 transition-all ${
                currentStep?.layerIndex === 0
                  ? 'border-sky-500 bg-sky-50/90 dark:bg-sky-950/35 ring-2 ring-sky-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                    User Space
                  </span>
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                    CPU Ring 3 · Unprivileged
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {spec.cCall}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                Dining Room — your app + glibc wrapper. Cannot touch disks, NICs, or other processes’ RAM.
              </p>
            </div>

            {/* Layer 1: Syscall Trap Boundary */}
            <div
              className={`rounded-xl border border-dashed p-3 transition-all ${
                currentStep?.layerIndex === 1
                  ? 'border-amber-500 bg-amber-50/90 dark:bg-amber-950/35 ring-2 ring-amber-500/25'
                  : 'border-amber-400/50 dark:border-amber-700/60 bg-amber-50/30 dark:bg-amber-950/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                  ⚡ Syscall Interface ({isReturning ? 'sysret ↑' : 'syscall trap ↓'})
                </span>
                <span className="font-mono text-[10.5px] font-semibold text-amber-700 dark:text-amber-400">
                  {spec.syscallNum}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px]">
                <span className="rounded bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-300">
                  RAX={isReturning ? spec.returnRax : spec.registers.rax}
                </span>
                <span className="rounded bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-300">
                  RDI={spec.registers.rdi}
                </span>
                <span className="rounded bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-300">
                  RSI={spec.registers.rsi}
                </span>
              </div>
            </div>

            {/* Layer 2: Kernel Space (Ring 0) */}
            <div
              className={`rounded-xl border p-3.5 transition-all ${
                currentStep?.layerIndex === 2
                  ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 ring-2 ring-amber-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                    Kernel Space
                  </span>
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                    CPU Ring 0 · Full Hardware Privilege
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SUBSYSTEMS.map((sub) => {
                  const Icon = sub.icon;
                  const isTarget = spec.subsystem === sub.id;
                  const isLit = isTarget && currentStep?.layerIndex === 2;
                  return (
                    <div
                      key={sub.id}
                      className={`rounded-lg border px-2 py-2 text-center transition-all ${
                        isLit
                          ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-md scale-[1.03]'
                          : isTarget
                            ? 'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                            : 'border-zinc-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 opacity-65'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 mx-auto mb-1" />
                      <div className="font-mono text-[10px] font-bold leading-tight">
                        {sub.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Layer 3: Hardware */}
            <div
              className={`rounded-xl border p-3 transition-all ${
                currentStep?.layerIndex === 3
                  ? 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/35 ring-2 ring-emerald-500/25'
                  : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                    Physical Hardware
                  </span>
                </div>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  Target: {spec.hardware}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Step Explanation & Live strace Output */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          {/* Active Step Card */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex-1">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Execution Inspector
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${
                  currentStep?.ring.includes('Ring 0') || currentStep?.ring === 'Hardware'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                }`}
              >
                {currentStep ? currentStep.ring : 'Ring 3 (Idle)'}
              </span>
            </div>

            {currentStep ? (
              <motion.div
                key={`${selectedId}-${stepIndex}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1.5">
                  {currentStep.phase}
                </h4>
                <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {currentStep.summary}
                </p>
              </motion.div>
            ) : (
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1.5">
                  Ready to cross the kernel boundary
                </h4>
                <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                  Click any operation pill above or press <strong>Run</strong> to trace how Linux
                  safely switches CPU rings, validates permissions, talks to hardware, and returns
                  to your program.
                </p>
              </div>
            )}

            {/* Step Progress Dots */}
            <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStepIndex(n);
                    }}
                    className={`h-2 flex-1 rounded-full transition cursor-pointer ${
                      stepIndex >= n
                        ? n >= 5
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                        : 'bg-zinc-200 dark:bg-slate-800'
                    }`}
                    aria-label={`Jump to step ${n}`}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                <span>Typical cost: {spec.latency}</span>
                <span>Return: {spec.returnRax}</span>
              </div>
            </div>
          </div>

          {/* Live strace Terminal */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1117] p-3.5 text-slate-200 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
              <span className="font-mono text-[11px] font-bold text-emerald-400">
                $ strace -p 889
              </span>
              <span className="font-mono text-[10px] text-slate-500">live kernel trace</span>
            </div>
            <div className="space-y-1.5 font-mono text-[11px] leading-relaxed overflow-x-auto">
              {straceHistory.map((line, i) => (
                <div
                  key={`${i}-${line}`}
                  className={
                    i === straceHistory.length - 1
                      ? 'text-amber-300 font-semibold'
                      : 'text-slate-400'
                  }
                >
                  {line}
                </div>
              ))}
              {stepIndex > 0 && stepIndex < 6 && (
                <div className="text-sky-400 animate-pulse">
                  {spec.cCall} &lt;in kernel...&gt;
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
