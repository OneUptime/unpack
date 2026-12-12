import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Box, FolderTree, Server } from 'lucide-react';
import {
  Brick,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Quiz,
  SceneLabel,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Terminal,
  TONES,
  Warning,
  type TermCommand,
  type Tone,
} from '../../../learn';
import { Eyebrow, StepPanel } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: namespaces from the kernel's side                         */
/* ------------------------------------------------------------------ */

const nsSteps = [
  <>
    Every process points at one namespace of each type: mounts, PIDs, network, hostname (UTS) and more. At boot there’s
    one of each, shared by everyone.
  </>,
  <>
    <code>unshare</code> asks the kernel for <b>new namespaces</b> and starts sh inside them. Nothing is emulated: sh is
    an ordinary process whose pointers lead somewhere else.
  </>,
  <>
    Inside, sh is <b>PID 1</b>. The host still sees it as PID 31415. PID namespaces nest: a process has a number in its
    own namespace and in each one above it.
  </>,
  <>
    sh sets the hostname to <b>box</b>. That changes only its own UTS namespace. Everyone outside still sees
    prod-server-1.
  </>,
  <>
    <code>nsenter</code> calls <b>setns()</b> to move a new bash into the existing namespaces. That’s exactly what{' '}
    <code>docker exec</code> does.
  </>,
  <>
    When PID 1 inside exits, the kernel kills everything else in its PID namespace. With nobody left inside, the
    namespaces are <b>freed</b>.
  </>,
];

const NS_CODE: { title: string; code: string; hl?: number[] }[] = [
  {
    title: 'same number, same namespace',
    code: `$ sudo readlink /proc/$$/ns/uts /proc/1/ns/uts
uts:[4026531838]
uts:[4026531838]`,
    hl: [2, 3],
  },
  {
    title: 'make new namespaces',
    code: `$ sudo unshare --uts --pid --fork --mount-proc sh
# what unshare asks the kernel for:
unshare(CLONE_NEWNS|CLONE_NEWUTS|CLONE_NEWPID) = 0
clone(...) = 31415      # the child starts inside`,
    hl: [3],
  },
  {
    title: 'one process, two PIDs',
    code: `# inside the new namespace
$ echo $$
1
# on the host
$ ps -o pid,cmd -p 31415
    PID CMD
  31415 sh`,
    hl: [3, 7],
  },
  {
    title: 'a private hostname',
    code: `# inside
$ hostname box
$ readlink /proc/$$/ns/uts
uts:[4026532297]
# on the host
$ hostname
prod-server-1`,
    hl: [4],
  },
  {
    title: 'join existing namespaces',
    code: `$ sudo nsenter --target 31415 --uts --pid --mount bash
$ ps -e
    PID TTY          TIME CMD
      1 pts/0    00:00:00 sh
      2 pts/1    00:00:00 bash
      3 pts/1    00:00:00 ps`,
    hl: [5],
  },
  {
    title: 'all gone',
    code: `$ exit          # sh, PID 1 inside, exits
$ ls /proc/31415
ls: cannot access '/proc/31415': No such file or directory`,
    hl: [3],
  },
];

function NsChips({ hostname, pidNs, hot }: { hostname: string; pidNs: string; hot?: 'host' | 'pid' }) {
  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      <Chip tone={hot === 'host' ? 'accent' : 'neutral'} solid={hot === 'host'}>
        hostname: {hostname}
      </Chip>
      <Chip tone={hot === 'pid' ? 'accent' : 'neutral'}>pid ns {pidNs}</Chip>
    </div>
  );
}

function NamespaceSteps() {
  return (
    <Figure title="Namespaces, from the kernel’s side" steps={nsSteps}>
      {(step) => {
        const inner = step >= 1;
        const freed = step === 5;
        const c = NS_CODE[step];
        return (
          <div className="mx-auto grid max-w-[940px] items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <Group label="host namespaces" icon={Server} dashed={false} active={step === 0}>
              <NsChips hostname="prod-server-1" pidNs="4026531836" />
              <div className="grid gap-1.5">
                <Brick label="systemd" meta="PID 1" size="sm" />
                <Brick label="sshd" meta="PID 640" size="sm" />
                <Brick label="bash" meta="PID 2210" size="sm" />
              </div>
              <AnimatePresence initial={false}>
                {inner && (
                  <motion.div
                    key="inner"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="mt-6"
                  >
                    <Group label={freed ? 'freed' : 'new namespaces'} icon={Box} active={step >= 1 && step <= 4} dim={freed}>
                      <NsChips
                        hostname={step >= 3 ? 'box' : 'prod-server-1'}
                        pidNs="4026532299"
                        hot={step === 3 ? 'host' : undefined}
                      />
                      <div className="grid gap-1.5">
                        <Brick
                          label="sh"
                          meta={step >= 2 ? 'PID 1 · host 31415' : 'host 31415'}
                          size="sm"
                          state={freed ? 'ghost' : step === 2 ? 'active' : 'normal'}
                        />
                        <AnimatePresence initial={false}>
                          {step >= 4 && (
                            <Brick
                              key="bash"
                              label="bash"
                              meta="PID 2 · host 31502"
                              size="sm"
                              state={freed ? 'ghost' : step === 4 ? 'active' : 'normal'}
                            />
                          )}
                        </AnimatePresence>
                      </div>
                    </Group>
                  </motion.div>
                )}
              </AnimatePresence>
            </Group>
            <StepPanel id={step} title={c.title}>
              <CodeCard code={c.code} highlight={c.hl} />
            </StepPanel>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a cgroup by hand                                          */
/* ------------------------------------------------------------------ */

type CgLast = 'none' | 'mkdir' | 'exists' | 'read-max' | 'set-max' | 'join' | 'run-big' | 'run-small' | 'exit' | 'events' | 'missing';

interface CgState {
  created: boolean;
  limited: boolean;
  joined: boolean;
  hits: number;
  kills: number;
  lastExit: number;
  lastRun: null | { mib: number; killed: boolean };
  last: CgLast;
}

const CG_START: CgState = {
  created: false,
  limited: false,
  joined: false,
  hits: 0,
  kills: 0,
  lastExit: 0,
  lastRun: null,
  last: 'none',
};

const CG = '/sys/fs/cgroup/demo';
const noDir = (file: string) => ({
  out: `cat: ${CG}/${file}: No such file or directory`,
  error: true,
});

function run(mib: number) {
  return (s: CgState): ReturnType<TermCommand<CgState>['run']> => {
    const killed = s.joined && s.limited && mib > 100;
    if (killed) {
      return {
        out: 'Killed',
        error: true,
        state: {
          ...s,
          hits: s.hits + 1,
          kills: s.kills + 1,
          lastExit: 137,
          lastRun: { mib, killed: true },
          last: 'run-big',
        },
      };
    }
    return { state: { ...s, lastExit: 0, lastRun: { mib, killed: false }, last: 'run-small' } };
  };
}

const cgCommands: TermCommand<CgState>[] = [
  {
    cmd: `sudo mkdir ${CG}`,
    when: (s) => !s.created,
    run: (s) =>
      s.created
        ? { out: `mkdir: cannot create directory '${CG}': File exists`, error: true, state: { ...s, lastExit: 1, last: 'exists' } }
        : { state: { ...s, created: true, lastExit: 0, last: 'mkdir' } },
  },
  {
    cmd: `cat ${CG}/memory.max`,
    when: (s) => s.created && !s.limited,
    run: (s) =>
      s.created
        ? { out: s.limited ? '104857600' : 'max', state: { ...s, lastExit: 0, last: 'read-max' } }
        : { ...noDir('memory.max'), state: { ...s, lastExit: 1, last: 'missing' } },
  },
  {
    cmd: `echo 100M | sudo tee ${CG}/memory.max`,
    when: (s) => s.created && !s.limited,
    run: (s) =>
      s.created
        ? { out: '100M', state: { ...s, limited: true, lastExit: 0, last: 'set-max' } }
        : {
            out: `tee: ${CG}/memory.max: No such file or directory`,
            error: true,
            state: { ...s, lastExit: 1, last: 'missing' },
          },
  },
  {
    cmd: `echo $$ | sudo tee ${CG}/cgroup.procs`,
    when: (s) => s.limited && !s.joined,
    run: (s) =>
      s.created
        ? { out: '2210', state: { ...s, joined: true, lastExit: 0, last: 'join' } }
        : {
            out: `tee: ${CG}/cgroup.procs: No such file or directory`,
            error: true,
            state: { ...s, lastExit: 1, last: 'missing' },
          },
  },
  {
    cmd: `python3 -c 'x = bytearray(200 * 1024 * 1024)'`,
    when: (s) => s.joined,
    run: (s) => run(200)(s),
  },
  {
    cmd: 'echo $?',
    when: (s) => s.lastRun !== null && s.last !== 'exit',
    run: (s) => ({ out: String(s.lastExit), state: { ...s, lastExit: 0, last: 'exit' } }),
  },
  {
    cmd: `cat ${CG}/memory.events`,
    when: (s) => s.kills > 0,
    run: (s) =>
      s.created
        ? {
            out: ['low 0', 'high 0', `max ${s.hits * 37}`, `oom ${s.kills}`, `oom_kill ${s.kills}`, 'oom_group_kill 0'],
            state: { ...s, lastExit: 0, last: 'events' },
          }
        : { ...noDir('memory.events'), state: { ...s, lastExit: 1, last: 'missing' } },
  },
  {
    cmd: `python3 -c 'x = bytearray(50 * 1024 * 1024)'`,
    when: (s) => s.kills > 0,
    run: (s) => run(50)(s),
  },
];

const CG_TEXT: Record<CgLast, (s: CgState) => React.ReactNode> = {
  none: () => (
    <>
      In cgroup v2, the whole interface is a folder: <code>/sys/fs/cgroup</code>. Start by making a new group in it.
    </>
  ),
  mkdir: () => (
    <>
      <b>mkdir</b> created a cgroup. The kernel filled the new folder with control files on its own:{' '}
      <code>memory.max</code>, <code>cpu.max</code>, <code>cgroup.procs</code> and dozens more.
    </>
  ),
  exists: () => <>That cgroup already exists.</>,
  'read-max': (s) =>
    s.limited ? (
      <>The kernel stores the limit in bytes: 100M is 104,857,600.</>
    ) : (
      <>
        <b>max</b> means no limit. Every new cgroup starts unlimited.
      </>
    ),
  'set-max': () => (
    <>
      Writing to the file <b>is</b> the setting. The group may now use at most 100 MiB of RAM. But nothing is in the group
      yet.
    </>
  ),
  join: () => (
    <>
      Writing a PID to <b>cgroup.procs</b> moved this shell into the group. Every program it starts from now on lands in
      the group too.
    </>
  ),
  'run-big': () => (
    <>
      python tried to use 200 MiB. At 100 MiB the kernel’s <b>OOM killer</b> ran inside this cgroup only and killed it. The
      rest of the machine didn’t notice.
    </>
  ),
  'run-small': (s) =>
    s.joined && s.limited ? (
      <>50 MiB fits under the limit, so python finished normally. Limits only bite when you cross them.</>
    ) : (
      <>No limit applies to this shell yet, so python could use as much as it wanted.</>
    ),
  exit: (s) =>
    s.lastRun?.killed ? (
      <>
        <b>137</b> = 128 + 9: killed by SIGKILL. In Docker or Kubernetes this is the famous <code>OOMKilled</code>.
      </>
    ) : (
      <>0: success.</>
    ),
  events: () => (
    <>
      <b>memory.events</b> counts how often the group hit its limit (<code>max</code>) and how many processes the OOM killer
      took (<code>oom_kill</code>). Container tools read exactly this file.
    </>
  ),
  missing: () => <>That file doesn’t exist yet: create the cgroup first.</>,
};

function CgroupScene({ s }: { s: CgState }) {
  const lr = s.lastRun;
  const SCALE = 250;
  return (
    <div className="flex h-full flex-col">
      <Group label="/sys/fs/cgroup" icon={FolderTree} dashed={false} className="w-full">
        <div className="grid gap-1.5">
          <Brick label="system.slice" meta="services" size="sm" state="dim" />
          <Brick label="user.slice" meta="logins" size="sm" state="dim" />
          <AnimatePresence initial={false}>
            {s.created && (
              <motion.div
                key="demo"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`rounded-xl border-[1.5px] p-3 ${TONES.accent.border} bg-surface`}
              >
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[12.5px]">
                  <span className="font-semibold text-ink">demo/</span>
                  {s.kills > 0 && (
                    <Chip tone="bad" solid>
                      oom_kill {s.kills}
                    </Chip>
                  )}
                </div>
                <div className="grid gap-1 font-mono text-[12px]">
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">memory.max</span>
                    <span className={s.limited ? 'font-semibold text-accent-ink' : 'text-ink-2'}>{s.limited ? '100M' : 'max'}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">cgroup.procs</span>
                    <span className={s.joined ? 'font-semibold text-accent-ink' : 'text-ink-4'}>{s.joined ? '2210 (bash)' : 'empty'}</span>
                  </div>
                </div>
                {lr && (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[11.5px] text-ink-3">
                      <span>last python run</span>
                      <span className="font-mono">{lr.killed ? 'killed at 100 MiB' : `${lr.mib} MiB, finished`}</span>
                    </div>
                    <div className="relative h-4 w-full overflow-hidden rounded-md border border-line-2 bg-surface-2">
                      <motion.div
                        className={`absolute inset-y-0 left-0 ${lr.killed ? 'bg-bad' : 'bg-ok'}`}
                        initial={false}
                        animate={{ width: `${(Math.min(lr.mib, s.limited && s.joined ? 100 : lr.mib) / SCALE) * 100}%` }}
                        transition={{ type: 'spring', stiffness: 160, damping: 24 }}
                      />
                      {lr.killed && (
                        <div
                          className="dash-x absolute inset-y-0 my-auto h-[2px] text-bad"
                          style={{ left: `${(100 / SCALE) * 100}%`, width: `${((lr.mib - 100) / SCALE) * 100}%` }}
                        />
                      )}
                      {s.limited && (
                        <div className="absolute inset-y-0 w-[2px] bg-ink" style={{ left: `${(100 / SCALE) * 100}%` }} />
                      )}
                    </div>
                    <div className="mt-1 flex justify-between font-mono text-[10px] text-ink-4">
                      <span>0</span>
                      {s.limited && <span>limit 100M</span>}
                      <span>{SCALE} MiB</span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Group>
      <SceneLabel className="min-h-[4.5em]">{CG_TEXT[s.last](s)}</SceneLabel>
    </div>
  );
}

function CgroupLab() {
  const [state, setState] = useState<CgState>(CG_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Limit memory with a cgroup, by hand"
      kind="live"
      onReset={() => {
        setState(CG_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Terminal
          key={session}
          title="alice@prod-server-1: ~"
          commands={cgCommands}
          state={state}
          onState={setState}
          height={300}
          intro={['# A server with no swap. Let’s cap memory for this shell.', '# Click the suggested commands, in order.']}
        />
        <CgroupScene s={state} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: cpu.max is a budget per period                            */
/* ------------------------------------------------------------------ */

const PERIOD = 100; // ms

function CpuMaxLab() {
  const [quota, setQuota] = useState(5); // tenths of a CPU
  const [threads, setThreads] = useState(4);
  const quotaMs = (quota / 10) * PERIOD;
  const runMs = Math.min(PERIOD, quotaMs / threads);
  const throttled = runMs < PERIOD;
  const waitMs = PERIOD - runMs;
  const fmt = (ms: number) => `${Number.isInteger(ms) ? ms : ms.toFixed(1)} ms`;
  const runPct = (runMs / PERIOD) * 100;
  const v: { tone: Tone; text: React.ReactNode } = throttled
    ? {
        tone: threads > 1 && waitMs >= 50 ? 'bad' : 'warn',
        text: (
          <>
            {threads === 1 ? 'The thread' : `${threads} threads together`} burn the {fmt(quotaMs)} budget in just{' '}
            <b>{fmt(runMs)}</b>, then everything waits <b>{fmt(waitMs)}</b> for the next period. A request arriving in that
            gap waits too.
          </>
        ),
      }
    : {
        tone: 'ok',
        text: (
          <>
            The budget covers every thread for the whole period, so nothing is throttled.{' '}
            {threads < quota / 10 ? 'Some of the quota goes unused.' : ''}
          </>
        ),
      };

  return (
    <Figure
      title="What cpu.max does to a busy app"
      kind="play"
      onReset={() => {
        setQuota(5);
        setThreads(4);
      }}
      controls={
        <Controls>
          <Slider
            label="CPU limit"
            value={quota}
            min={1}
            max={20}
            onChange={setQuota}
            format={(q) => `${(q / 10).toFixed(1)} CPU`}
            hint="Docker’s --cpus, Kubernetes’ limits.cpu"
          />
          <Slider label="Busy threads in the app" value={threads} min={1} max={8} onChange={setThreads} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-6">
        <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <CodeCard title="cpu.max" code={`${Math.round(quotaMs * 1000)} ${PERIOD * 1000}`} />
          <div className="grid grid-cols-3 gap-4">
            <Stat size="sm" value={fmt(quotaMs)} label="budget per 100 ms" />
            <Stat size="sm" value={fmt(runMs)} label="each thread runs" tone="accent" />
            <Stat size="sm" value={throttled ? fmt(waitMs) : '0 ms'} label="then throttled" tone={throttled ? 'bad' : undefined} />
          </div>
        </div>

        <div>
          <Eyebrow>three periods of 100 ms</Eyebrow>
          <div className="grid gap-1.5">
            {Array.from({ length: threads }, (_, t) => (
              <div key={t} className="grid grid-cols-[62px_minmax(0,1fr)] items-center gap-2">
                <span className="font-mono text-[11px] text-ink-3">thread {t + 1}</span>
                <div className="flex h-4 gap-[3px]">
                  {[0, 1, 2].map((p) => (
                    <div key={p} className="relative flex-1 overflow-hidden rounded-[4px] bg-bad-soft">
                      <motion.div
                        className="absolute inset-y-0 left-0 bg-accent"
                        initial={false}
                        animate={{ width: `${runPct}%` }}
                        transition={{ type: 'spring', stiffness: 170, damping: 26 }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-[62px_minmax(0,1fr)] gap-2">
            <span />
            <div className="flex justify-between font-mono text-[10px] text-ink-4">
              <span>0</span>
              <span>100</span>
              <span>200</span>
              <span>300 ms</span>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[3px] bg-accent" /> running
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[3px] bg-bad-soft" /> throttled: budget spent, waiting for the next period
            </span>
          </div>
        </div>
        <SceneLabel className={`!mt-0 !text-[13.5px] ${TONES[v.tone].text}`}>{v.text}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function NamespacesAndCgroups() {
  return (
    <>
      <Lead>
        The kernel has no idea what a container is. A container is an ordinary process with two kernel features applied:{' '}
        <b>namespaces</b>, which change what it can see, and <b>cgroups</b>, which limit what it can use. Use both by hand
        and you’ve built a container.
      </Lead>

      <h2>Namespaces: what a process can see</h2>
      <p>
        A{' '}
        <Term def="A kernel feature that gives a group of processes their own private copy of one global resource, such as the process list, the hostname or the network stack.">
          namespace
        </Term>{' '}
        wraps one global resource, like the list of processes or the network stack, so that processes inside get their own
        private copy. There are eight kinds, and a container normally gets a new one of most of them:
      </p>

      <Table
        head={['Namespace', 'Gives the process its own…']}
        rows={[
          [<code key="mnt">mnt</code>, 'list of mounted file systems, so it can have its own /'],
          [<code key="pid">pid</code>, 'process numbering, starting from PID 1'],
          [<code key="net">net</code>, 'network interfaces, IP addresses, routes, ports and firewall rules'],
          [<code key="uts">uts</code>, 'hostname'],
          [<code key="ipc">ipc</code>, 'shared-memory segments and message queues'],
          [<code key="user">user</code>, 'user IDs: root inside can be a nobody outside'],
          [<code key="cgroup">cgroup</code>, 'view of the cgroup tree, with its own group as the root'],
          [<code key="time">time</code>, 'boot and monotonic clocks (since kernel 5.6)'],
        ]}
      />

      <p>
        Inside the kernel, each process simply holds a pointer to one namespace of each kind. Three system calls move those
        pointers: <code>clone()</code> starts a child in new namespaces, <code>unshare()</code> gives the caller new ones,
        and <code>setns()</code> joins existing ones. Each namespace has an ID, visible in <code>/proc/PID/ns</code>:
      </p>

      <NamespaceSteps />

      <p>
        PID 1 inside a namespace has the same duties as the real PID 1: it adopts orphans and must collect zombies, and when
        it exits, everything else in the namespace is killed. That’s why a container stops when its main process exits, and
        why a container’s main process should reap its children (or run under a tiny init such as{' '}
        <code>tini</code>, which is what <code>docker run --init</code> adds).
      </p>

      <h2>cgroups: what a process can use</h2>
      <p>
        A{' '}
        <Term def="Control group: a set of processes that the kernel accounts and limits together, for CPU, memory, disk I/O and number of processes.">
          cgroup
        </Term>{' '}
        is a group of processes that the kernel measures and limits as one. In cgroup v2, which every current distribution
        uses, there is no special tool: the interface is a file system. Make a folder to create a group, write a PID to put a
        process in it, write a number to set a limit.
      </p>

      <CgroupLab />

      <p>
        Every process on the machine is in exactly one cgroup, and children start in their parent’s. systemd uses this for
        everything: each service gets its own group, which is how <code>systemctl stop</code> can find and kill every process
        a service started. <code>systemd-cgls</code> shows the tree, and <code>systemd-cgtop</code> shows each group’s usage
        live.
      </p>

      <h2>CPU limits are a time budget</h2>
      <p>
        Memory limits are simple: cross the line and something is killed. CPU limits work differently. The file{' '}
        <code>cpu.max</code> holds two numbers in microseconds: a <b>quota</b> and a <b>period</b>. <code>50000 100000</code>{' '}
        means “50 ms of CPU time in every 100 ms”, which is half a CPU. When the group has spent its quota, all its threads
        are paused until the next period starts. This is called{' '}
        <Term def="Pausing a cgroup’s threads because they used up their CPU quota for the current period. They resume when the next period starts.">
          throttling
        </Term>
        .
      </p>

      <CpuMaxLab />

      <p>
        The catch is that the quota is shared by all threads. Four busy threads spend a 50 ms budget in 12.5 ms of real time,
        then sit idle for 87.5 ms, even if the machine has idle cores. The average looks fine; the slowest requests don’t.
        Every group counts its throttling in <code>cpu.stat</code>. Here is a service that systemd limits to half a CPU:
      </p>

      <CodeBlock
        lang="bash"
        title="is this service being throttled?"
        code={`$ grep throttled /sys/fs/cgroup/system.slice/api.service/cpu.stat
nr_throttled 4812           # periods in which the group ran out of quota
throttled_usec 397145210    # total time spent throttled, in microseconds`}
      />

      <Warning title="CPU limits can quietly add latency">
        If a service’s p99 latency is bad but its CPU usage looks low, check <code>nr_throttled</code>. A multi-threaded app
        under a tight <code>cpu.max</code> stalls for most of every period. Raise the limit, make the app run fewer busy
        threads (recent Go and Java runtimes size their thread pools from <code>cpu.max</code>), or rely on{' '}
        <code>cpu.weight</code>, which shares CPU fairly under contention without a hard ceiling.
      </Warning>

      <h2>A container in a dozen commands</h2>
      <p>
        Put the pieces together: a folder with a tiny Linux userland to act as <code>/</code>, a cgroup with limits, and new
        namespaces. This is, in essence, what Docker and every other container runtime do for you:
      </p>

      <CodeBlock
        lang="bash"
        title="build-a-box.sh"
        code={`# 1. A root file system: a tiny Alpine Linux, unpacked into a folder
mkdir -p ~/box/rootfs
curl -sL https://dl-cdn.alpinelinux.org/alpine/v3.20/releases/x86_64/alpine-minirootfs-3.20.3-x86_64.tar.gz \\
  | tar -xz -C ~/box/rootfs

# 2. A cgroup with limits, and this shell inside it
sudo mkdir /sys/fs/cgroup/box
echo "50000 100000" | sudo tee /sys/fs/cgroup/box/cpu.max    # half a CPU
echo 256M | sudo tee /sys/fs/cgroup/box/memory.max           # 256 MiB of RAM
echo $$ | sudo tee /sys/fs/cgroup/box/cgroup.procs

# 3. New namespaces, with the Alpine folder as /
sudo unshare --mount --uts --ipc --net --pid --fork \\
  chroot ~/box/rootfs /bin/sh -c 'mount -t proc proc /proc && hostname box && exec /bin/sh'`}
      />

      <p>
        Inside, <code>ps</code> shows only two or three processes, <code>hostname</code> says box, <code>/</code> is Alpine,
        and the network has nothing but a loopback interface. Real runtimes use <code>pivot_root</code> rather than{' '}
        <code>chroot</code> and add a few things on top: a virtual network cable (a veth pair) to the host, a user
        namespace, and security filters such as seccomp and capabilities. But the core is what you just saw.
      </p>

      <InProduction title="Your container settings are these files">
        <code>docker run --memory=256m --cpus=0.5</code> and a Kubernetes container with <code>limits.memory: 256Mi</code> and{' '}
        <code>limits.cpu: 500m</code> both end up as <code>memory.max = 268435456</code> and{' '}
        <code>cpu.max = 50000 100000</code> in the container’s cgroup. CPU <b>requests</b> become <code>cpu.weight</code>.
        When a container misbehaves, its cgroup’s <code>memory.events</code> and <code>cpu.stat</code> tell you what the kernel
        did to it.
      </InProduction>

      <Deeper title="User namespaces, and debugging with nsenter">
        <p>
          A <b>user namespace</b> maps user IDs: UID 0 inside can be UID 100000 outside. Inside, the process is root and can
          mount things or bind to port 80 in its own namespaces; outside, it’s a nobody. Try{' '}
          <code>unshare --user --map-root-user id</code> as a normal user: it prints <code>uid=0(root)</code> (some
          distributions, such as recent Ubuntu releases, restrict this for security). Rootless Docker and Podman are built
          on this.
        </p>
        <p>
          <b>nsenter</b> is a great debugging tool. A container image often has no <code>ss</code>, <code>ip</code> or{' '}
          <code>tcpdump</code>, but the host does. Find the container’s main PID with{' '}
          <code>docker inspect -f '{'{{.State.Pid}}'}' web</code>, then run{' '}
          <code>sudo nsenter -t &lt;PID&gt; -n ss -tlnp</code>: the host’s ss, inside the container’s network namespace.
        </p>
      </Deeper>

      <Quiz
        question="A container’s cpu.max is “50000 100000”. Its app runs 4 busy threads on a machine with 16 idle cores. What happens in each 100 ms period?"
        options={[
          'Each thread runs for 50 ms, then waits 50 ms.',
          'All four run for 12.5 ms, using up the 50 ms quota together, then all wait about 87.5 ms.',
          'Only one thread may run at a time, for 50 ms.',
          'Nothing: the limit only applies when the machine is busy.',
        ]}
        answer={1}
        explain="The quota is CPU time for the whole group. Four threads running in parallel consume 4 ms of quota per millisecond, so 50 ms is gone after 12.5 ms and the group is throttled for the rest of the period, idle cores or not."
      />

      <Takeaways
        items={[
          <>
            A container is an ordinary process. <b>Namespaces</b> decide what it can see; <b>cgroups</b> decide how much
            it can use.
          </>,
          <>
            Namespaces are kernel objects: <code>clone</code> and <code>unshare</code> create them, <code>setns</code>{' '}
            joins them (that’s <code>docker exec</code>), and <code>/proc/PID/ns</code> shows them.
          </>,
          <>
            cgroup v2 is a folder of files. <code>memory.max</code> triggers the OOM killer inside the group;{' '}
            <code>cpu.max</code> is a time budget per period, and busy threads spend it fast.
          </>,
        ]}
      />
    </>
  );
}
