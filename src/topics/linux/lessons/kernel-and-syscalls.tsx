import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Cog, FileCode2, Library, Monitor, ShieldCheck, SquareTerminal } from 'lucide-react';
import {
  Analogy,
  Arrow,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Sequence,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Terminal,
  Token,
  useSteps,
  type SeqActor,
  type SeqMessage,
  type TermCommand,
} from '../../../learn';
import { Band, Boundary, Facts, Lift, Machine, StepPanel, strace } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: follow printf("hi\n") down to the screen and back          */
/* ------------------------------------------------------------------ */

const journeySteps = [
  <>
    Your program calls <code>printf("hi\n")</code>. That’s an ordinary function in the <b>C library</b> (libc), running
    in user space just like your own code.
  </>,
  <>
    libc formats the text into a buffer. To actually show it, it must ask the kernel, so it calls the <b>write</b>{' '}
    system call: <code>write(1, "hi\n", 3)</code>.
  </>,
  <>
    The <code>syscall</code> instruction switches the CPU into <b>kernel mode</b> and jumps to the one entry point the
    kernel chose at boot. Your code can’t pick where it lands.
  </>,
  <>
    The kernel <b>checks</b> the request: is file descriptor 1 open for writing, and is the buffer really this process’s
    memory? Then it looks up what fd 1 is: your terminal.
  </>,
  <>
    The <b>terminal driver</b> takes the 3 bytes, and <b>hi</b> appears on your screen.
  </>,
  <>
    The CPU drops back to <b>user mode</b> with the result: 3 bytes written. printf returns and your program carries on,
    as if write were a normal function.
  </>,
];

const HELLO_C = `#include <stdio.h>

int main(void) {
    printf("hi\\n");
    return 0;
}`;

/** Where the call is at each step. */
const JOURNEY_AT = ['program', 'libc', 'handler', 'handler', 'driver', 'program'] as const;
const JOURNEY_TOKEN = [
  'printf("hi\\n")',
  'write(1, "hi\\n", 3)',
  'write(1, "hi\\n", 3)',
  'write(1, "hi\\n", 3)',
  '"hi\\n"',
  '3',
];

function JourneyInspector({ step }: { step: number }) {
  switch (step) {
    case 0:
      return (
        <StepPanel id={0} title="Your code">
          <CodeCard title="hello.c" lang="ts" code={HELLO_C} highlight={[4]} />
        </StepPanel>
      );
    case 1:
      return (
        <StepPanel id={1} title="Inside libc">
          <Facts
            keyWidth={120}
            rows={[
              ['printf', <>formats the text into stdout’s buffer: <code>hi\n</code></>],
              ['stdout', 'is a terminal, so libc sends each line as soon as it ends'],
              ['write(1, buf, 3)', 'fd 1 is standard output; 3 is the number of bytes'],
            ]}
          />
        </StepPanel>
      );
    case 2:
      return (
        <StepPanel id={2} title="The CPU registers, just before syscall">
          <Facts
            keyWidth={44}
            rows={[
              ['rax', <><b>1</b>: the number of the write system call</>],
              ['rdi', <><b>1</b>: which file descriptor (standard output)</>],
              ['rsi', <><b>0x55d1c4e3b2a0</b>: where the bytes are</>],
              ['rdx', <><b>3</b>: how many bytes</>],
            ]}
            highlight={[0]}
          />
        </StepPanel>
      );
    case 3:
      return (
        <StepPanel id={3} title="The kernel’s checks">
          <Facts
            keyWidth={64}
            rows={[
              ['fd 1', 'open, and opened for writing ✓'],
              ['buffer', 'all 3 bytes are inside this process’s memory ✓'],
              ['target', <>fd 1 is <code>/dev/pts/0</code>, your terminal</>],
            ]}
          />
        </StepPanel>
      );
    case 4:
      return (
        <StepPanel id={4} title="Your screen">
          <CodeCard title="terminal" code={'$ ./hello\nhi'} highlight={[2]} />
        </StepPanel>
      );
    default:
      return (
        <StepPanel id={5} title="Back in user mode">
          <Facts
            keyWidth={64}
            rows={[
              ['rax', <><b>3</b>: bytes written (an error would be a negative number)</>],
              ['printf', 'returns 3, the number of characters printed'],
              ['next', <>your program runs <code>return 0;</code> and exits</>],
            ]}
            highlight={[0]}
          />
        </StepPanel>
      );
  }
}

function PrintfJourney() {
  return (
    <Figure title={'Follow printf("hi\\n") to your screen'} steps={journeySteps}>
      {(step) => {
        const at = JOURNEY_AT[step];
        const token = (
          <Token layoutId="printf-token" tone={step === 5 ? 'ok' : 'accent'}>
            {JOURNEY_TOKEN[step]}
          </Token>
        );
        return (
          <div className="mx-auto grid max-w-[980px] items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <Machine>
              <Band label="user space" hint="ring 3" edge="top" active={step <= 1 || step === 5}>
                <Row gap={2}>
                  <Lift on={at === 'program'}>
                    <Node
                      icon={FileCode2}
                      label="your program"
                      sub="./hello"
                      size="sm"
                      active={step === 0 || step === 5}
                      slot={at === 'program' ? token : undefined}
                    />
                  </Lift>
                  <Arrow label="calls" flow={step === 1} active={step === 1} />
                  <Lift on={at === 'libc'}>
                    <Node
                      icon={Library}
                      label="C library"
                      sub="libc"
                      size="sm"
                      active={step === 1}
                      slot={at === 'libc' ? token : undefined}
                    />
                  </Lift>
                </Row>
              </Band>

              <Boundary active={step === 2 || step === 5} />

              <Band label="kernel space" hint="ring 0" shade={1} edge="bottom" active={step >= 2 && step <= 4}>
                <Row gap={2}>
                  <Lift on={at === 'handler'}>
                    <Node
                      icon={ShieldCheck}
                      label="write() handler"
                      sub="checks, then acts"
                      size="sm"
                      active={step === 2 || step === 3}
                      slot={at === 'handler' ? token : undefined}
                    />
                  </Lift>
                  <Arrow label="3 bytes" flow={step === 4} active={step === 4} />
                  <Lift on={at === 'driver'}>
                    <Node
                      icon={Monitor}
                      label="terminal driver"
                      sub="/dev/pts/0"
                      size="sm"
                      active={step === 4}
                      slot={at === 'driver' ? token : undefined}
                    />
                  </Lift>
                </Row>
              </Band>
            </Machine>
            <div className="min-h-[200px]">
              <JourneyInspector step={step} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: what does a system call cost?                             */
/* ------------------------------------------------------------------ */

const ONE_MB = 1 << 20;
/** About 0.5 µs to enter the kernel, do a small write's bookkeeping and return, on a modern server. */
const CALL_NS = 500;
/** Copying the bytes themselves, at about 5 GB/s. */
const COPY_NS_PER_BYTE = 0.2;

function fmtBytes(n: number) {
  return n >= 1024 ? `${n / 1024} KB` : `${n} B`;
}

function fmtTime(ns: number) {
  if (ns >= 1e9) return `${(ns / 1e9).toFixed(2)} s`;
  if (ns >= 1e8) return `${Math.round(ns / 1e6)} ms`;
  if (ns >= 1e6) return `${(ns / 1e6).toFixed(1)} ms`;
  return `${Math.round(ns / 1e3)} µs`;
}

function costOf(size: number) {
  const calls = ONE_MB / size;
  const crossing = calls * CALL_NS;
  const copying = ONE_MB * COPY_NS_PER_BYTE;
  return { calls, crossing, copying, total: crossing + copying };
}

function ChoppedFile({ pieces }: { pieces: number }) {
  const drawable = pieces <= 64;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px] text-ink-3">
        <span>
          1 MB of data, cut into <b className="tabular text-ink">{pieces.toLocaleString('en-US')}</b>{' '}
          {pieces === 1 ? 'piece' : 'pieces'}
        </span>
        <span className="font-mono">one piece = one write()</span>
      </div>
      <div className="flex h-9 w-full gap-[2px] overflow-hidden rounded-xl border border-line-2 bg-surface-2 p-[3px]">
        {drawable ? (
          Array.from({ length: pieces }).map((_, i) => (
            <motion.div
              key={`${pieces}-${i}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: Math.min(i, 40) * 0.008 }}
              className="h-full flex-1 rounded-[5px] bg-accent"
            />
          ))
        ) : (
          <div
            className="relative h-full w-full rounded-[6px]"
            style={{
              background:
                'repeating-linear-gradient(90deg, var(--accent) 0 2px, color-mix(in oklab, var(--accent) 35%, transparent) 2px 3px)',
            }}
          >
            <span className="absolute inset-0 grid place-items-center">
              <span className="rounded-full bg-surface/90 px-2 py-0.5 font-mono text-[10.5px] text-ink-2">
                too many pieces to draw
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function TimeSplit({ crossing, copying }: { crossing: number; copying: number }) {
  const total = crossing + copying;
  const crossPct = (crossing / total) * 100;
  return (
    <div>
      <div className="mb-1.5 text-[12px] text-ink-3">Where the time goes</div>
      <div className="flex h-9 w-full overflow-hidden rounded-xl border border-line-2 bg-surface-2">
        <motion.div
          className="h-full bg-ink-4/60"
          initial={false}
          animate={{ width: `${crossPct}%` }}
          transition={{ type: 'spring', stiffness: 160, damping: 24 }}
        />
        <motion.div
          className="h-full bg-accent"
          initial={false}
          animate={{ width: `${100 - crossPct}%` }}
          transition={{ type: 'spring', stiffness: 160, damping: 24 }}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] bg-ink-4/60" /> crossing into the kernel and back
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] bg-accent" /> copying your bytes
        </span>
      </div>
    </div>
  );
}

function SyscallCost() {
  const [exp, setExp] = useState(0);
  const size = 2 ** exp;
  const c = costOf(size);
  const worst = costOf(1);
  const share = c.crossing / c.total;
  const code = `char buf[${size}];
for (int i = 0; i < ${c.calls}; i++)
    write(fd, buf, ${size});   // 1 MB in total`;

  return (
    <Figure
      title="How many system calls does it take to write 1 MB?"
      kind="play"
      onReset={() => setExp(0)}
      controls={
        <Controls>
          <Slider
            label="Bytes per write()"
            value={exp}
            min={0}
            max={16}
            onChange={setExp}
            format={(v) => fmtBytes(2 ** v)}
            hint="How much data the program hands the kernel in each call"
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-7">
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <CodeCard title="write 1 MB to a file" lang="ts" code={code} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat size="sm" value={c.calls.toLocaleString('en-US')} label="write() calls" tone="accent" />
            <Stat size="sm" value={fmtTime(c.total)} label="total time" />
            <Stat size="sm" value={`${(share * 100).toFixed(share > 0.99 ? 2 : 0)}%`} label="spent just crossing" />
          </div>
        </div>
        <ChoppedFile pieces={c.calls} />
        <TimeSplit crossing={c.crossing} copying={c.copying} />
        <SceneLabel className="!mt-0 !text-[14px]">
          {size === 1 ? (
            <>
              One byte per call: over a million trips into the kernel, and almost all the time goes on the trips, not the
              data.
            </>
          ) : (
            <>
              <b>{Math.round(worst.total / c.total).toLocaleString('en-US')}× faster</b> than one byte at a time.{' '}
              {size >= 4096
                ? 'Past a few KB per call, copying the bytes dominates and bigger buffers stop helping much.'
                : 'Every doubling of the buffer halves the number of trips.'}
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: watch cat talk to the kernel with strace                   */
/* ------------------------------------------------------------------ */

type Run = 'none' | 'cat' | 'trace' | 'secret' | 'trace-secret' | 'ls';
interface StraceState {
  run: Run;
  /** Bumped on every command so the conversation replays. */
  n: number;
}

const TRACE_NOTES = [
  strace('openat(AT_FDCWD, "/etc/ld.so.cache", O_RDONLY|O_CLOEXEC)', 3),
  strace('openat(AT_FDCWD, "/lib/x86_64-linux-gnu/libc.so.6", O_RDONLY|O_CLOEXEC)', 3),
  strace('read(3, "\\177ELF\\2\\1\\1\\3\\0\\0\\0\\0\\0\\0\\0\\0\\3\\0>\\0\\1\\0\\0\\0\\220\\243\\2\\0\\0\\0\\0\\0"..., 832)', 832),
  strace('openat(AT_FDCWD, "notes.txt", O_RDONLY)', 3),
  strace('read(3, "buy milk\\n", 131072)', 9),
  'write(1, "buy milk\\n", 9buy milk',
  ')               = 9',
  strace('read(3, "", 131072)', 0),
  '+++ exited with 0 +++',
];

const TRACE_SECRET = [
  strace('openat(AT_FDCWD, "/etc/ld.so.cache", O_RDONLY|O_CLOEXEC)', 3),
  strace('openat(AT_FDCWD, "/lib/x86_64-linux-gnu/libc.so.6", O_RDONLY|O_CLOEXEC)', 3),
  strace('openat(AT_FDCWD, "secret.txt", O_RDONLY)', '-1 EACCES (Permission denied)'),
  'cat: secret.txt: Permission denied',
  '+++ exited with 1 +++',
];

const straceCommands: TermCommand<StraceState>[] = [
  {
    cmd: 'cat notes.txt',
    run: (s) => ({ out: 'buy milk', state: { run: 'cat', n: s.n + 1 } }),
  },
  {
    cmd: 'strace -e trace=openat,read,write cat notes.txt',
    run: (s) => ({ out: TRACE_NOTES, state: { run: 'trace', n: s.n + 1 } }),
  },
  {
    cmd: 'cat secret.txt',
    run: (s) => ({ out: 'cat: secret.txt: Permission denied', error: true, state: { run: 'secret', n: s.n + 1 } }),
  },
  {
    cmd: 'strace -e trace=openat cat secret.txt',
    run: (s) => ({ out: TRACE_SECRET, state: { run: 'trace-secret', n: s.n + 1 } }),
  },
  {
    cmd: 'ls -l notes.txt secret.txt',
    when: (s) => s.run === 'secret' || s.run === 'trace-secret' || s.run === 'ls',
    run: (s) => ({
      out: [
        '-rw-r--r-- 1 alice alice  9 Mar  3 10:12 notes.txt',
        '-rw------- 1 root  root  42 Mar  3 09:30 secret.txt',
      ],
      state: { run: 'ls', n: s.n + 1 },
    }),
  },
];

const ACTORS: SeqActor[] = [
  { key: 'cat', label: 'cat', sub: 'user space', icon: SquareTerminal },
  { key: 'kernel', label: 'kernel', sub: 'kernel space', icon: Cog },
];

const NOTES_TALK: SeqMessage[] = [
  { from: 'cat', to: 'kernel', label: 'openat("notes.txt")', sub: 'may alice read it?' },
  { from: 'kernel', to: 'cat', label: 'fd 3', reply: true },
  { from: 'cat', to: 'kernel', label: 'read(3, …)' },
  { from: 'kernel', to: 'cat', label: '"buy milk\\n"', sub: '9 bytes', reply: true },
  { from: 'cat', to: 'kernel', label: 'write(1, …, 9)', sub: 'fd 1 is the terminal' },
  { from: 'kernel', to: 'cat', label: '9 bytes written', reply: true },
  { from: 'cat', to: 'kernel', label: 'read(3, …)' },
  { from: 'kernel', to: 'cat', label: '0 · end of file', reply: true },
];

const SECRET_TALK: SeqMessage[] = [
  { from: 'cat', to: 'kernel', label: 'openat("secret.txt")', sub: 'may alice read it?' },
  { from: 'kernel', to: 'cat', label: '-1 EACCES', sub: 'Permission denied', reply: true, tone: 'bad' },
  { from: 'cat', to: 'kernel', label: 'write(2, "cat: …")', sub: 'fd 2 is stderr' },
  { from: 'cat', to: 'kernel', label: 'exit_group(1)', sub: 'exit status 1' },
];

const STRACE_TEXT: Record<Run, React.ReactNode> = {
  none: <>Run a command. Each system call will appear here as a message between cat and the kernel.</>,
  cat: (
    <>
      cat printed the file without ever touching the disk. To see what it asked the kernel for, run it under{' '}
      <code>strace</code>.
    </>
  ),
  trace: (
    <>
      Open, read, write, read again: that’s all of cat’s real work. The last read returns <b>0</b>, which means end of
      file. (The “buy milk” inside the write line is cat’s own output, printed while strace waited for the result.)
    </>
  ),
  secret: <>Refused. But who refused it, and where? Run it under strace.</>,
  'trace-secret': (
    <>
      The <b>kernel</b> refused <code>openat</code> with the error code <b>EACCES</b>. cat just turned that code into
      the message you know, and exited with status 1.
    </>
  ),
  ls: (
    <>
      secret.txt belongs to root, and only its owner may read it (<code>rw-------</code>). The kernel checks this on
      every open.
    </>
  ),
};

function Conversation({ messages }: { messages: SeqMessage[] }) {
  const api = useSteps(messages.length, { autoplay: true, interval: 650 });
  return <Sequence actors={ACTORS} messages={messages} step={api.step} rowHeight={40} />;
}

function StraceLab() {
  const [state, setState] = useState<StraceState>({ run: 'none', n: 0 });
  const [session, setSession] = useState(0);
  const talk =
    state.run === 'trace' ? NOTES_TALK : state.run === 'trace-secret' ? SECRET_TALK : null;
  return (
    <Figure
      title="Watch a program talk to the kernel"
      kind="live"
      onReset={() => {
        setState({ run: 'none', n: 0 });
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Terminal
          key={session}
          title="alice@server: ~"
          commands={straceCommands}
          state={state}
          onState={setState}
          height={300}
          intro={['# You are alice. This folder holds notes.txt and secret.txt.', '# Click a command below, or type it.']}
        />
        <div className="flex h-full flex-col">
          {talk ? (
            <Conversation key={state.n} messages={talk} />
          ) : (
            <Sequence actors={ACTORS} messages={NOTES_TALK} step={-1} rowHeight={40} />
          )}
          <SceneLabel className="min-h-[4.5em]">{STRACE_TEXT[state.run]}</SceneLabel>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function KernelAndSyscalls() {
  return (
    <>
      <Lead>
        Every program you run on Linux, from <code>ls</code> to Postgres, is locked out of the hardware: it can’t read the
        disk, draw on the screen or send a packet by itself. It can only <b>ask the kernel</b>. Once you see that one
        rule, a lot of Linux starts to make sense.
      </Lead>

      <h2>Two worlds: user space and the kernel</h2>
      <p>
        The{' '}
        <Term def="The core of the operating system. It is the only program with full control of the hardware, and it decides which program runs, how much memory each gets and who may open which file.">
          kernel
        </Term>{' '}
        is one program that is always running. It starts when the machine boots and stays in memory until it shuts
        down. Linux, strictly speaking, is just this kernel. Everything else (your shell, <code>ls</code>, nginx,
        Postgres) is a normal program running on top of it.
      </p>
      <p>
        The CPU itself keeps the two apart. It runs in one of two modes. In <b>kernel mode</b> (“ring 0” on x86) code may
        do anything: touch any memory, talk to any device. In <b>user mode</b> (ring 3) code can only work on its own
        memory. If it tries to touch a device or the kernel’s memory, the CPU stops it and hands control to the kernel,
        which usually kills the program with a <i>segmentation fault</i>.
      </p>
      <p>
        Only the kernel runs in kernel mode. Every other program, even one started by root, lives in{' '}
        <b>user space</b>. That’s why a bug in your app can crash your app but not the machine, and why one program can’t
        peek at another’s memory.
      </p>

      <Analogy title="A bank with a teller window">
        Customers (programs) never walk into the vault (the hardware). They fill in a slip and pass it through the window
        (a system call). The teller (the kernel) checks they’re allowed, does the work, and passes the result back. Every
        customer goes through the same window, and the teller never lets anyone behind the counter.
      </Analogy>

      <h2>Follow one line of code to your screen</h2>
      <p>
        The way a program asks is called a{' '}
        <Term def="A request from a program to the kernel, such as open a file, read from it, start a process or send data. The CPU switches into kernel mode to run it, then switches back.">
          system call
        </Term>
        , or syscall. Here is the whole trip for the smallest C program there is. Notice how much happens in user space
        before the kernel is involved at all, and how short the kernel’s part is.
      </p>

      <PrintfJourney />

      <p>
        Every language ends up in the same place. Python’s <code>print</code>, Go’s <code>fmt.Println</code> and Node’s{' '}
        <code>console.log</code> all finish with the same <code>write</code> system call. Only the user-space code in
        front of it differs.
      </p>

      <h2>What can a program ask for?</h2>
      <p>
        Linux has a few hundred system calls, but a handful do most of the work. Each one is a narrow, well-checked door:
      </p>

      <Table
        head={['Job', 'Common system calls', 'You use them when you…']}
        rows={[
          ['Files', <code key="f">openat, read, write, close, stat</code>, 'open, read or save a file'],
          ['Processes', <code key="p">clone, execve, wait4, kill, exit_group</code>, 'start a program, wait for it, stop it'],
          ['Memory', <code key="m">mmap, brk, munmap</code>, 'allocate memory or load a library'],
          ['Network', <code key="n">socket, connect, accept, sendto, recvfrom</code>, 'open or accept a connection'],
          ['Time', <code key="t">clock_gettime, nanosleep</code>, 'read the clock or sleep'],
        ]}
      />

      <p>
        Errors come from here too. When a system call fails, the kernel returns a small error number, and libc turns it
        into the messages you have seen a thousand times: <code>ENOENT</code> is “No such file or directory”,{' '}
        <code>EACCES</code> is “Permission denied” and <code>ENOSPC</code> is “No space left on device”.
      </p>

      <h2>Watch a program talk to the kernel</h2>
      <p>
        <code>strace</code> runs a program and prints every system call it makes, with its arguments and its result. It
        is the closest thing Linux has to an X-ray. Try it on <code>cat</code>, first on a file alice may read, then on
        one she may not:
      </p>

      <StraceLab />

      <p>
        Two things stand out. Before cat touches notes.txt, it opens and reads the C library: starting a program is work
        too. Without the <code>-e</code> filter you would see a few dozen calls, many of them mapping memory and loading
        libraries. And
        “Permission denied” isn’t cat’s idea. It is the kernel’s answer to <code>openat</code>, passed on to you.
      </p>

      <h2>System calls are cheap, but not free</h2>
      <p>
        A trip into the kernel and back takes a few hundred nanoseconds. The CPU switches mode, the kernel saves your
        registers and checks every argument, and on many CPUs the protections against Spectre-style attacks add a bit
        more. That’s nothing for one call, and a lot for a million. Drag the slider:
      </p>

      <SyscallCost />

      <p>
        This is why buffering exists. libc collects your <code>printf</code> output and calls <code>write</code> once per
        line on a terminal, and once per 4 KB or so when the output is a file or a pipe. <code>cat</code> reads and
        writes 128 KB at a time. Databases group many small changes into one write.
      </p>

      <CodeBlock
        lang="bash"
        title="count a program’s system calls"
        code={`$ strace -c -f ./my-app          # summary table when it exits
$ sudo strace -c -p 4242         # attach to a running process; Ctrl+C for the table
$ sudo strace -f -e trace=openat -p 4242   # just the files it opens`}
      />

      <InProduction title="Use strace briefly">
        When a service burns CPU in the kernel (the <code>sy</code> number in <code>top</code>), a few seconds of{' '}
        <code>strace -c -p</code> usually shows the culprit: thousands of tiny reads or writes. The fix is bigger batches.
        But strace slows the traced program down a lot, often several times over, so attach for seconds, not minutes.
        For long or high-traffic tracing, <code>perf trace</code> and eBPF tools are far lighter.
      </InProduction>

      <Deeper title="What exactly happens at the boundary (x86-64)">
        <p>
          A system call is just a number. The program puts it in the <code>rax</code> register (<code>read</code> is 0,{' '}
          <code>write</code> is 1, <code>openat</code> is 257) and up to six arguments in <code>rdi</code>,{' '}
          <code>rsi</code>, <code>rdx</code>, <code>r10</code>, <code>r8</code> and <code>r9</code>. Then it runs the{' '}
          <code>syscall</code> instruction.
        </p>
        <p>
          The CPU switches to ring 0 and jumps to the single entry address the kernel stored in a special register at
          boot. The kernel saves the user registers, looks up number <code>rax</code> in its system call table and runs
          the handler. The result goes back in <code>rax</code>: a byte count, say, or a negative error such as −13 (
          <code>EACCES</code>), which libc turns into a return value of −1 plus <code>errno</code>. Then{' '}
          <code>sysret</code> drops back to ring 3, at the instruction right after <code>syscall</code>.
        </p>
        <p>
          A few calls never cross at all. <code>clock_gettime</code> and <code>gettimeofday</code> read the time from a
          small page the kernel maps into every process (the vDSO), so they cost tens of nanoseconds instead of hundreds.
        </p>
      </Deeper>

      <Quiz
        question="A program wants to send data over the network. What actually happens?"
        options={[
          'It writes the bytes straight into the network card’s memory.',
          'It makes a system call such as sendto, and the kernel drives the network card.',
          'libc talks to the network card directly, so the kernel isn’t involved.',
          'It switches the CPU into kernel mode and runs its own driver code.',
        ]}
        answer={1}
        explain="Only the kernel may drive hardware. libc’s send() is a thin wrapper around the sendto system call, and the syscall instruction can only enter the kernel at the kernel’s own entry point, so a program can never run its own code in kernel mode."
      />

      <Takeaways
        items={[
          <>
            Programs run in <b>user space</b> and can’t touch hardware or each other’s memory. Only the <b>kernel</b> runs
            with full control.
          </>,
          <>
            A <b>system call</b> is the one door between them: the CPU enters the kernel at a fixed point, the kernel
            checks the request, does the work and returns a result or an error code.
          </>,
          <>
            Each crossing costs a few hundred nanoseconds, so make fewer, bigger calls. <code>strace</code> shows you every
            call a program makes.
          </>,
        ]}
      />
    </>
  );
}
