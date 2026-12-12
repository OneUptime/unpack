import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GitFork, SquareTerminal } from 'lucide-react';
import {
  Arrow,
  Brick,
  Chip,
  CodeBlock,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Quiz,
  SceneLabel,
  Table,
  Takeaways,
  Term,
  Terminal,
  Warning,
  type TermCommand,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: fork, then exec                                           */
/* ------------------------------------------------------------------ */

const forkSteps = [
  <>
    You type <code>ls</code>. <b>bash</b> (PID 2210) has to start a new program, and on Linux that takes two system
    calls.
  </>,
  <>
    <code>fork()</code>: the kernel <b>copies</b> bash. The child gets a new PID, 2301, and a copy of the parent’s memory,
    open files and current directory.
  </>,
  <>
    Both copies carry on from the same line of code. fork() returns <b>2301</b> in the parent and <b>0</b> in the child,
    so each knows which one it is.
  </>,
  <>
    The child calls <code>execve("/usr/bin/ls")</code>. The kernel <b>replaces</b> its program and memory with ls. Same
    PID, same open files.
  </>,
  <>
    ls prints to file descriptor 1, which it inherited: your terminal. Then it exits with status 0, and for a moment it
    is a <b>zombie</b>: dead, but its status not yet collected.
  </>,
  <>
    bash has been waiting in <code>wait()</code>. It gets the status (that’s <code>$?</code>), the kernel removes the
    zombie for good, and you get your prompt back.
  </>,
];

function ProcCard({
  title,
  note,
  rows,
  focus,
  ghost,
  dim,
}: {
  title: React.ReactNode;
  note?: React.ReactNode;
  rows: { label: React.ReactNode; meta: string; state?: 'normal' | 'active' | 'ghost' | 'dim'; tone?: Tone }[];
  focus?: boolean;
  ghost?: boolean;
  dim?: boolean;
}) {
  return (
    <Group label={title} icon={SquareTerminal} active={focus} dashed={!!ghost} dim={dim} className="w-full">
      <div className="mb-2 flex h-6 items-center">{note}</div>
      <div className="grid gap-1.5">
        {rows.map((r) => (
          <Brick key={r.meta} label={r.label} meta={r.meta} size="sm" state={r.state} tone={r.tone} />
        ))}
      </div>
    </Group>
  );
}

function ForkArrow({ step }: { step: number }) {
  const back = step >= 4;
  const label = ['', 'fork()', 'fork()', 'execve()', 'exit(0)', 'status 0'][step];
  const on = step >= 1;
  const flow = step === 1 || step === 3 || step === 5;
  return (
    <>
      <div className="flex justify-center md:hidden">
        <Arrow dir={back ? 'up' : 'down'} label={label || undefined} flow={flow} active={on} dashed={!on} />
      </div>
      <div className="hidden h-full md:flex">
        <Arrow dir={back ? 'left' : 'right'} label={label || undefined} flow={flow} active={on} dashed={!on} />
      </div>
    </>
  );
}

function ForkExec() {
  return (
    <Figure title="How bash starts ls: fork, then exec" steps={forkSteps}>
      {(step) => {
        const parentRows = [
          { label: '/usr/bin/bash', meta: 'program' },
          { label: 'bash’s code and data', meta: 'memory' },
          { label: '0 1 2 → terminal', meta: 'open files' },
        ];
        let child: React.ReactNode;
        if (step === 0) {
          child = (
            <ProcCard
              title="no child yet"
              ghost
              rows={[
                { label: '—', meta: 'program', state: 'ghost' },
                { label: '—', meta: 'memory', state: 'ghost' },
                { label: '—', meta: 'open files', state: 'ghost' },
              ]}
            />
          );
        } else if (step <= 2) {
          child = (
            <ProcCard
              title="bash (copy) · PID 2301"
              focus={step === 1}
              note={step === 2 ? <Chip tone="accent" solid>fork() returned 0</Chip> : undefined}
              rows={[
                { label: '/usr/bin/bash', meta: 'program', state: step === 1 ? 'active' : 'normal' },
                { label: 'copy of bash’s', meta: 'memory', state: step === 1 ? 'active' : 'normal' },
                { label: '0 1 2 → terminal', meta: 'open files', state: step === 1 ? 'active' : 'normal' },
              ]}
            />
          );
        } else if (step === 3) {
          child = (
            <ProcCard
              title="ls · PID 2301"
              focus
              note={<Chip tone="accent">same PID, new program</Chip>}
              rows={[
                { label: '/usr/bin/ls', meta: 'program', state: 'active' },
                { label: 'ls’s code and data', meta: 'memory', state: 'active' },
                { label: '0 1 2 → terminal', meta: 'open files', tone: 'ok' },
              ]}
            />
          );
        } else if (step === 4) {
          child = (
            <ProcCard
              title="ls · PID 2301 · zombie"
              focus
              note={<Chip tone="warn">all that’s left: exit status 0</Chip>}
              rows={[
                { label: 'freed', meta: 'program', state: 'ghost' },
                { label: 'freed', meta: 'memory', state: 'ghost' },
                { label: 'closed', meta: 'open files', state: 'ghost' },
              ]}
            />
          );
        } else {
          child = (
            <ProcCard
              title="PID 2301 · gone"
              ghost
              dim
              rows={[
                { label: '—', meta: 'program', state: 'ghost' },
                { label: '—', meta: 'memory', state: 'ghost' },
                { label: '—', meta: 'open files', state: 'ghost' },
              ]}
            />
          );
        }
        const parentNote =
          step === 2 ? (
            <Chip tone="accent" solid>
              fork() returned 2301
            </Chip>
          ) : step === 3 || step === 4 ? (
            <Chip>waiting for 2301…</Chip>
          ) : step === 5 ? (
            <Chip tone="ok" solid>
              wait() → status 0 · $? = 0
            </Chip>
          ) : undefined;
        return (
          <div className="mx-auto grid max-w-[820px] items-center gap-3 md:grid-cols-[minmax(0,1fr)_104px_minmax(0,1fr)]">
            <ProcCard
              title="bash · PID 2210"
              focus={step === 0 || step === 5}
              note={parentNote}
              rows={parentRows.map((r) => ({ ...r, state: step === 1 ? ('active' as const) : ('normal' as const) }))}
            />
            <ForkArrow step={step} />
            {child}
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the process tree, live                                    */
/* ------------------------------------------------------------------ */

type Worker = 'run' | 'zombie' | 'gone';
type Last =
  | 'none'
  | 'ps'
  | 'term-ignored'
  | 'killed-into-zombie'
  | 'killed-reaped'
  | 'zombie-noop'
  | 'app-stopped'
  | 'no-such';

interface TreeState {
  app: boolean;
  worker: Worker;
  zombie: boolean;
  termTried: boolean;
  last: Last;
  changed: number[];
}

const START: TreeState = { app: true, worker: 'run', zombie: true, termTried: false, last: 'none', changed: [] };

interface PsRow {
  user: string;
  pid: number;
  ppid: number;
  c: number;
  stime: string;
  tty: string;
  time: string;
  stat: string;
  depth: number;
  cmd: string;
}

function psRows(s: TreeState, self: string): PsRow[] {
  const rows: PsRow[] = [
    { user: 'root', pid: 1, ppid: 0, c: 0, stime: '09:01', tty: '?', time: '00:00:03', stat: 'Ss', depth: 0, cmd: '/sbin/init' },
    { user: 'root', pid: 733, ppid: 1, c: 0, stime: '09:01', tty: 'tty1', time: '00:00:00', stat: 'Ss', depth: 0, cmd: '/bin/login -p --' },
    { user: 'alice', pid: 2210, ppid: 733, c: 0, stime: '10:02', tty: 'tty1', time: '00:00:00', stat: 'S', depth: 1, cmd: '-bash' },
    { user: 'alice', pid: 2419, ppid: 2210, c: 0, stime: '10:15', tty: 'tty1', time: '00:00:00', stat: 'R+', depth: 2, cmd: self },
  ];
  const worker = (depth: number, ppid: number): PsRow => ({
    user: 'alice',
    pid: 3101,
    ppid,
    c: s.worker === 'run' ? 97 : 0,
    stime: '09:58',
    tty: '?',
    time: '00:16:40',
    stat: s.worker === 'run' ? 'R' : 'Z',
    depth,
    cmd: s.worker === 'run' ? 'python3 app.py --worker' : '[python3] <defunct>',
  });
  if (s.app) {
    rows.push({ user: 'alice', pid: 3100, ppid: 1, c: 0, stime: '09:58', tty: '?', time: '00:00:01', stat: 'Sl', depth: 0, cmd: 'python3 app.py' });
    if (s.worker !== 'gone') rows.push(worker(1, 3100));
    if (s.zombie) {
      rows.push({ user: 'alice', pid: 3102, ppid: 3100, c: 0, stime: '09:58', tty: '?', time: '00:00:00', stat: 'Z', depth: 1, cmd: '[python3] <defunct>' });
    }
  } else if (s.worker === 'run') {
    rows.push(worker(0, 1));
  }
  return rows;
}

const forest = (r: PsRow) => (r.depth === 0 ? r.cmd : `${' '.repeat((r.depth - 1) * 4)} \\_ ${r.cmd}`);

function psNarrow(s: TreeState): string[] {
  const head = '    PID    PPID STAT CMD';
  const lines = psRows(s, 'ps -eo pid,ppid,stat,cmd --forest').map(
    (r) => `${String(r.pid).padStart(7)} ${String(r.ppid).padStart(7)} ${r.stat.padEnd(4)} ${forest(r)}`,
  );
  return [head, ...lines];
}

function psEf(s: TreeState): string[] {
  const head = 'UID          PID    PPID  C STIME TTY          TIME CMD';
  const lines = psRows(s, 'ps -ef --forest').map(
    (r) =>
      `${r.user.padEnd(8)} ${String(r.pid).padStart(7)} ${String(r.ppid).padStart(7)} ${String(r.c).padStart(2)} ${r.stime} ${r.tty.padEnd(8)} ${r.time} ${forest(r)}`,
  );
  return [head, ...lines];
}

const words = (input: string) => input.trim().split(/\s+/);
const isKill = (input: string, pid: number, sigs: string[]) => {
  const w = words(input);
  if (w[0] !== 'kill' || w[w.length - 1] !== String(pid)) return false;
  const flags = w.slice(1, -1).join(' ');
  return sigs.includes(flags);
};
const TERM = ['', '-TERM', '-15', '-SIGTERM', '-s TERM', '-s SIGTERM'];
const KILL = ['-9', '-KILL', '-SIGKILL', '-s KILL', '-s SIGKILL'];
const noSuch = (pid: number) => ({ out: `bash: kill: (${pid}) - No such process`, error: true });

const treeCommands: TermCommand<TreeState>[] = [
  {
    cmd: 'ps -eo pid,ppid,stat,cmd --forest',
    run: (s) => ({ out: psNarrow(s), state: { ...s, last: 'ps', changed: [] } }),
  },
  {
    cmd: 'ps -ef --forest',
    hidden: true,
    run: (s) => ({ out: psEf(s), state: { ...s, last: 'ps', changed: [] } }),
  },
  {
    cmd: 'kill -TERM 3101',
    match: (i) => isKill(i, 3101, TERM),
    when: (s) => s.worker === 'run',
    run: (s) => {
      if (s.worker === 'gone') return noSuch(3101);
      if (s.worker === 'zombie') return { state: { ...s, last: 'zombie-noop', changed: [3101] } };
      return { state: { ...s, termTried: true, last: 'term-ignored', changed: [3101] } };
    },
  },
  {
    cmd: 'kill -9 3101',
    match: (i) => isKill(i, 3101, KILL),
    when: (s) => s.termTried && s.worker === 'run',
    run: (s) => {
      if (s.worker === 'gone') return noSuch(3101);
      if (s.worker === 'zombie') return { state: { ...s, last: 'zombie-noop', changed: [3101] } };
      return s.app
        ? { state: { ...s, worker: 'zombie', last: 'killed-into-zombie', changed: [3101] } }
        : { state: { ...s, worker: 'gone', last: 'killed-reaped', changed: [] } };
    },
  },
  {
    cmd: 'kill -9 3102',
    match: (i) => isKill(i, 3102, KILL) || isKill(i, 3102, TERM),
    when: (s) => s.zombie,
    run: (s) => (s.zombie ? { state: { ...s, last: 'zombie-noop', changed: [3102] } } : noSuch(3102)),
  },
  {
    cmd: 'kill -TERM 3100',
    match: (i) => isKill(i, 3100, TERM) || isKill(i, 3100, KILL),
    when: (s) => s.app,
    run: (s) => {
      if (!s.app) return noSuch(3100);
      const worker: Worker = s.worker === 'zombie' ? 'gone' : s.worker;
      return {
        state: {
          ...s,
          app: false,
          zombie: false,
          worker,
          last: 'app-stopped',
          changed: worker === 'run' ? [3101] : [],
        },
      };
    },
  },
];

interface TreeRow {
  pid: number;
  name: string;
  depth: number;
  stat: 'S' | 'R' | 'Z';
  note?: string;
}

function treeRows(s: TreeState): TreeRow[] {
  const rows: TreeRow[] = [
    { pid: 1, name: 'init (systemd)', depth: 0, stat: 'S', note: 'adopts orphans' },
    { pid: 733, name: 'login', depth: 1, stat: 'S' },
    { pid: 2210, name: 'bash', depth: 2, stat: 'S', note: 'you' },
  ];
  if (s.app) rows.push({ pid: 3100, name: 'python3 app.py', depth: 1, stat: 'S', note: 'your app' });
  if (s.worker !== 'gone') {
    rows.push({
      pid: 3101,
      name: s.worker === 'run' ? 'app.py --worker' : '<defunct>',
      depth: s.app ? 2 : 1,
      stat: s.worker === 'run' ? 'R' : 'Z',
      note: s.worker === 'run' ? (s.app ? 'stuck, 97% CPU' : 'orphan, adopted by PID 1') : 'zombie',
    });
  }
  if (s.zombie) rows.push({ pid: 3102, name: '<defunct>', depth: 2, stat: 'Z', note: 'zombie' });
  return rows;
}

const STAT_CHIP: Record<TreeRow['stat'], { label: string; tone: Tone }> = {
  S: { label: 'S sleeping', tone: 'neutral' },
  R: { label: 'R running', tone: 'bad' },
  Z: { label: 'Z zombie', tone: 'warn' },
};

const TREE_TEXT: Record<Last, (s: TreeState) => React.ReactNode> = {
  none: () => (
    <>
      Start by looking at the tree: run the <code>ps</code> command.
    </>
  ),
  ps: (s) =>
    s.app && s.worker === 'run' && s.zombie ? (
      <>
        Every process has a parent (PPID). app.py has two children: a worker stuck in a busy loop (state <b>R</b>) and a{' '}
        <b>zombie</b> (state <b>Z</b>) it never cleaned up.
      </>
    ) : (
      <>The tree right now. PID 1 sits at the top, and every other process has a parent.</>
    ),
  'term-ignored': () => (
    <>
      <code>kill</code> printed nothing: SIGTERM was delivered. But the worker’s handler only sets a “please stop” flag,
      and its stuck loop never checks it. SIGTERM is a <b>request</b>.
    </>
  ),
  'killed-into-zombie': () => (
    <>
      SIGKILL can’t be caught or ignored, so the kernel ended the worker at once. But app.py never calls{' '}
      <code>wait()</code>, so 3101 is now a zombie too.
    </>
  ),
  'killed-reaped': () => (
    <>The kernel ended the worker, and its new parent, PID 1, collected the exit status at once. No zombie this time.</>
  ),
  'zombie-noop': () => (
    <>
      Nothing happened, and nothing can: a zombie has <b>already exited</b>. Only its parent can clear it, by calling{' '}
      <code>wait()</code>.
    </>
  ),
  'app-stopped': (s) =>
    s.worker === 'run' ? (
      <>
        app.py exited on SIGTERM. Its zombies passed to PID 1, which collected them at once. The stuck worker is now an{' '}
        <b>orphan</b>, adopted by PID 1.
      </>
    ) : (
      <>app.py exited on SIGTERM. Its zombies passed to PID 1, which collected them at once. The tree is clean.</>
    ),
  'no-such': () => <>That process doesn’t exist any more.</>,
};

function TreeScene({ state }: { state: TreeState }) {
  const rows = treeRows(state);
  return (
    <div className="flex h-full flex-col">
      <Group label="process tree" icon={GitFork} dashed={false} className="w-full">
        <div className="grid gap-1">
          <AnimatePresence initial={false}>
            {rows.map((r) => {
              const changed = state.changed.includes(r.pid);
              const chip = STAT_CHIP[r.stat];
              return (
                <motion.div
                  key={r.pid}
                  layout="position"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                  className={[
                    'flex items-center gap-2 rounded-lg px-2 py-1.5 font-mono text-[12px] transition-colors duration-300',
                    changed ? 'bg-accent-soft' : '',
                  ].join(' ')}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-1.5" style={{ paddingLeft: r.depth * 18 }}>
                    {r.depth > 0 && <span className="text-ink-4">└</span>}
                    <span className={`min-w-0 leading-tight [overflow-wrap:anywhere] ${r.stat === 'Z' ? 'text-ink-3' : 'text-ink'}`}>
                      {r.name}
                    </span>
                    <span className="tabular shrink-0 text-ink-4">{r.pid}</span>
                  </span>
                  {r.note && <span className="hidden shrink-0 text-[11px] text-ink-3 sm:inline">{r.note}</span>}
                  <Chip tone={chip.tone}>{chip.label}</Chip>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </Group>
      <SceneLabel className="min-h-[4.5em]">{TREE_TEXT[state.last](state)}</SceneLabel>
    </div>
  );
}

function ProcessTreeLab() {
  const [state, setState] = useState<TreeState>(START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Fix a misbehaving app from the shell"
      kind="live"
      onReset={() => {
        setState(START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Terminal
          key={session}
          title="alice@server: ~"
          commands={treeCommands}
          state={state}
          onState={setState}
          height={290}
          intro={[
            '# app.py is misbehaving: one worker is stuck at 100% CPU.',
            '# Look at the process tree, then try to fix it.',
            '# (Kernel threads are left out of ps here, to keep it short.)',
          ]}
        />
        <TreeScene state={state} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Processes() {
  return (
    <>
      <Lead>
        A program is a file on disk: <code>/usr/bin/ls</code> is just bytes. A <b>process</b> is that program running,
        loaded into memory with an ID, an owner, open files and a parent. Apart from the very first one, every process on
        a Linux machine was started by another process.
      </Lead>

      <h2>What a process has</h2>
      <p>
        The kernel keeps one entry per process in its process table. Each entry holds everything the process owns:
      </p>
      <ul>
        <li>
          <b>A PID</b>: its process ID, a number that is unique while it runs.
        </li>
        <li>
          <b>A parent</b>: the process that started it. Its ID is the <b>PPID</b>.
        </li>
        <li>
          <b>An owner</b>: the user it runs as, which decides what it may touch.
        </li>
        <li>
          <b>Its own memory</b>: code, data and stack that no other process can see.
        </li>
        <li>
          <b>Open files</b>: numbered handles to files, pipes and network connections, starting at 0, 1 and 2.
        </li>
      </ul>
      <p>
        You can read all of it, because the kernel shows each process as a folder of text files under{' '}
        <code>/proc</code>:
      </p>

      <CodeBlock
        lang="bash"
        title="a process, as files"
        code={`$ grep -E '^(Name|State|Pid|PPid|Uid)' /proc/2210/status
Name:   bash
State:  S (sleeping)
Pid:    2210
PPid:   733
Uid:    1000    1000    1000    1000`}
      />

      <h2>How a new process starts: fork, then exec</h2>
      <p>
        There is no single “run this program” system call. A process starts another program in two moves: first it{' '}
        <b>copies itself</b>, then the copy <b>replaces its own program</b>. Watch your shell run <code>ls</code>:
      </p>

      <ForkExec />

      <p>
        Copying a whole process sounds expensive, but the kernel cheats. After <code>fork</code>, parent and child share
        the same physical memory, marked read-only. Only when one of them writes to a page does the kernel copy that one
        page. This is called{' '}
        <Term def="A trick where two processes share the same memory pages until one of them writes. Only then does the kernel make a private copy of that page.">
          copy-on-write
        </Term>
        , and since the child usually calls <code>exec</code> straight away, almost nothing gets copied.
      </p>
      <p>
        The gap between the two steps is useful, too. For <code>ls &gt; out.txt</code>, bash forks, and in the child,
        before the exec, it reopens file descriptor 1 on <code>out.txt</code>. ls never knows it was redirected: it just
        writes to fd 1, as always.
      </p>

      <h2>Every process has a parent</h2>
      <p>
        Follow any process’s PPID upwards and you reach <b>PID 1</b>, the first process the kernel starts at boot. On
        most distributions that is <code>systemd</code>. It starts services, and it has one more job: it adopts{' '}
        <b>orphans</b>, processes whose parent has died.
      </p>
      <p>
        When a process exits, the kernel frees its memory and closes its files, but keeps a tiny record: its PID and exit
        status. That record waits for the parent to collect it with <code>wait()</code>. Until then, the dead process is
        a{' '}
        <Term def="A process that has exited but whose parent hasn’t collected its exit status yet. It uses no memory or CPU, just an entry in the process table.">
          zombie
        </Term>
        . A few zombies are harmless. Thousands mean a parent with a bug, and they can use up every free PID.
      </p>
      <p>Here is a small server with a sick app. Find out what’s wrong, then fix it:</p>

      <ProcessTreeLab />

      <p>
        The <code>STAT</code> column in <code>ps</code> tells you what each process is doing right now. The first letter
        is the state; extra letters add detail, such as <code>s</code> for a session leader, <code>l</code> for a
        program with several threads and <code>+</code> for “in the foreground of its terminal”.
      </p>

      <Table
        head={['STAT', 'State', 'What it means']}
        rows={[
          [<code key="r">R</code>, 'Running', 'On a CPU right now, or ready and waiting for one'],
          [<code key="s">S</code>, 'Sleeping', 'Waiting for something: a network packet, a timer, a keypress'],
          [
            <code key="d">D</code>,
            'Uninterruptible sleep',
            'Waiting for disk or other I/O. Can’t be interrupted, not even by SIGKILL, until the I/O finishes',
          ],
          [<code key="t">T</code>, 'Stopped', 'Paused by Ctrl+Z or SIGSTOP. SIGCONT resumes it'],
          [<code key="z">Z</code>, 'Zombie', 'Finished, but its parent hasn’t collected the exit status yet'],
        ]}
      />

      <h2>Signals: asking versus forcing</h2>
      <p>
        A{' '}
        <Term def="A small numbered notification the kernel delivers to a process, such as “please stop” (SIGTERM) or “your child exited” (SIGCHLD). The process can run a handler for most of them.">
          signal
        </Term>{' '}
        is a tiny message, just a number, that the kernel delivers to a process. For most signals the process can install
        a handler and decide what to do. Two of them are special, because the process never gets a say:{' '}
        <code>SIGKILL</code> and <code>SIGSTOP</code>.
      </p>

      <Table
        head={['Signal', 'Usually sent by', 'Can the program handle it?']}
        rows={[
          [<code key="int">SIGINT (2)</code>, 'Ctrl+C in a terminal', 'Yes. By default it ends the program'],
          [
            <code key="term">SIGTERM (15)</code>,
            <>
              <code>kill</code>, <code>systemctl stop</code>, <code>docker stop</code>
            </>,
            'Yes: it can finish its work and clean up, then exit',
          ],
          [<code key="kill">SIGKILL (9)</code>, <><code>kill -9</code>, the out-of-memory killer</>, 'No. The kernel removes the process at once'],
          [<code key="hup">SIGHUP (1)</code>, 'A closed terminal; by convention, “reload your config”', 'Yes'],
          [<code key="segv">SIGSEGV (11)</code>, 'The kernel, after an invalid memory access', 'In theory. In practice it means a crash'],
          [<code key="chld">SIGCHLD (17)</code>, 'The kernel, when a child exits', 'Yes. Ignored by default'],
        ]}
      />

      <p>
        When a process dies from a signal, the shell reports an exit status of <b>128 + the signal number</b>. That’s
        why an app killed by the out-of-memory killer or by <code>kill -9</code> “exits with 137”:
      </p>

      <CodeBlock
        lang="bash"
        title="exit codes from signals"
        code={`$ sleep 100        # press Ctrl+C
^C
$ echo $?
130                # 128 + 2: SIGINT
$ bash -c 'kill -TERM $$'; echo $?
Terminated
143                # 128 + 15: SIGTERM
$ bash -c 'kill -KILL $$'; echo $?
Killed
137                # 128 + 9: SIGKILL`}
      />

      <Warning title="Don’t reach for kill -9 first">
        SIGKILL gives a program no chance to clean up: no flushing buffers, no finishing the request in progress, no
        removing its lock file. Databases recover, but they have to work for it. Send SIGTERM, give the program a few
        seconds, and only then use SIGKILL.
      </Warning>

      <InProduction title="Every service manager stops things the same way">
        systemd, Docker and Kubernetes all send <b>SIGTERM</b>, wait for a grace period, then send <b>SIGKILL</b>. The
        defaults are 90 seconds for <code>systemctl stop</code>, 10 seconds for <code>docker stop</code> and 30 seconds
        for a Kubernetes pod. If your app ignores SIGTERM, every deploy waits out the full grace period and then kills it
        mid-request.
      </InProduction>

      <Deeper title="Threads are processes that share (almost) everything">
        <p>
          Linux makes threads with the same <code>clone</code> system call it uses for <code>fork</code>, just with flags
          that say “share the memory, the open files and the signal handlers”. Each thread has its own ID (a TID) and is
          scheduled on its own, so a program with 8 busy threads can use 8 cores.
        </p>
        <p>
          The PID you see in <code>ps</code> is really the thread-group ID: the ID of the first thread. Use{' '}
          <code>ps -eLf</code> or press <Term def="In top, press H to toggle between one line per process and one line per thread.">H</Term> in{' '}
          <code>top</code> to see each thread. That <code>l</code> in <code>Sl</code> means the process has several
          threads.
        </p>
      </Deeper>

      <Quiz
        question="ps shows a process in state Z, marked <defunct>. What will make it go away?"
        options={[
          'Sending it SIGKILL with kill -9.',
          'Its parent calling wait(), or the parent exiting so that PID 1 adopts the zombie and collects it.',
          'Nothing: the kernel deletes zombies on its own after a minute or so.',
          'Freeing memory, since zombies hold on to the RAM they used.',
        ]}
        answer={1}
        explain="A zombie has already exited and freed its memory. All that’s left is its exit status, waiting for its parent. Signals can’t reach the dead, so only a wait() from the parent clears it. If the parent dies, PID 1 adopts the zombie and collects it at once."
      />

      <Takeaways
        items={[
          <>
            A process is a running program with a <b>PID</b>, an owner, its own memory, open files and a <b>parent</b>.
            Together they form one tree with PID 1 at the root.
          </>,
          <>
            New programs start in two steps: <b>fork</b> copies the parent, <b>exec</b> replaces the copy’s program. When
            a child exits, its parent must <code>wait()</code> for its status, or it lingers as a zombie.
          </>,
          <>
            <b>SIGTERM</b> asks a process to stop; <b>SIGKILL</b> forces it. An exit status of 128 + N means “killed by
            signal N”: 137 is SIGKILL, 143 is SIGTERM.
          </>,
        ]}
      />
    </>
  );
}
