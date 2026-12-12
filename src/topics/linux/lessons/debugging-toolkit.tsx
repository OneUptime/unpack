import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, ClipboardList } from 'lucide-react';
import {
  Brick,
  Chip,
  CodeTabs,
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
  TONES,
  Warning,
  type TermCommand,
  type Tone,
} from '../../../learn';
import { Band, Machine, StepPanel } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: which tool answers which question                         */
/* ------------------------------------------------------------------ */

const mapSteps = [
  <>
    Start with the <b>whole machine</b>. How loaded is it, and has the kernel complained about anything (out-of-memory
    kills, disk errors)?
  </>,
  <>
    <b>CPU</b>: are the cores busy, and is work queueing up for them? Remember to compare the load with the number of
    cores.
  </>,
  <>
    <b>Memory</b>: is anything really short, or is it just cache? Look at “available”, and at whether the machine is
    swapping.
  </>,
  <>
    <b>Disk</b>: is it full, or just slow? Space and speed are separate questions with separate tools.
  </>,
  <>
    <b>Network</b>: who is listening, and are connections piling up somewhere? Count errors and drops on the interface.
  </>,
  <>
    Found a suspect? Zoom into <b>one process</b>: its state, the system calls it’s making, the files and sockets it has
    open.
  </>,
  <>
    Finally, its <b>story</b>: what the service logged before you arrived. Most mysteries end with a line in the logs.
  </>,
];

type MapFocus = 'kernel' | 'cpu' | 'mem' | 'disk' | 'net' | 'proc' | 'logs';
const MAP_FOCUS: MapFocus[] = ['kernel', 'cpu', 'mem', 'disk', 'net', 'proc', 'logs'];

const TOOLS: Record<MapFocus, { title: string; tools: [string, React.ReactNode][] }> = {
  kernel: {
    title: 'The whole machine',
    tools: [
      ['uptime', 'load averages, and how long since the last reboot'],
      ['sudo dmesg -T | tail', 'the kernel’s own log: OOM kills, disk and network errors'],
      ['top', 'the overview: load, CPU split, memory, busiest processes'],
    ],
  },
  cpu: {
    title: 'CPU',
    tools: [
      ['top', <>where CPU time goes: <code>us</code>, <code>sy</code>, <code>wa</code>, <code>id</code></>],
      ['vmstat 1', <>the <code>r</code> column: tasks running or waiting for a core</>],
      ['mpstat -P ALL 1', 'each core on its own: one maxed-out core hides in an average'],
    ],
  },
  mem: {
    title: 'Memory',
    tools: [
      ['free -h', <>the <b>available</b> column, not “free”</>],
      ['vmstat 1', <><code>si</code> and <code>so</code>: memory swapped in and out per second</>],
      ['sudo dmesg -T | grep -i oom', 'whether the OOM killer has struck'],
    ],
  },
  disk: {
    title: 'Disk',
    tools: [
      ['df -h', 'space left on each file system'],
      ['du -sh /var/log/*', 'which folder is eating it'],
      ['iostat -x 1', <><code>%util</code> and <code>await</code>: how busy, and how long each I/O takes</>],
    ],
  },
  net: {
    title: 'Network',
    tools: [
      ['sudo ss -tlnp', 'which process listens on which port, and how many connections wait'],
      ['ss -s', 'counts of connections by state'],
      ['ip -s link', 'bytes, errors and drops per interface'],
    ],
  },
  proc: {
    title: 'One process',
    tools: [
      ['ps -o pid,stat,%cpu,rss,cmd -p PID', 'its state (R, S, D, Z), CPU and memory'],
      ['sudo strace -f -p PID', 'the system calls it’s making right now'],
      ['sudo lsof -p PID', 'every file and socket it has open'],
    ],
  },
  logs: {
    title: 'Its story',
    tools: [
      ['systemctl status api', 'running or not, since when, last few log lines'],
      ['journalctl -u api --since "2 hours ago"', 'everything the service logged recently'],
      ['journalctl -p err -b', 'every error since boot, from every service'],
    ],
  },
};

function ToolList({ focus }: { focus: MapFocus }) {
  const t = TOOLS[focus];
  return (
    <StepPanel id={focus} title={t.title}>
      <div className="grid gap-2">
        {t.tools.map(([cmd, what]) => (
          <div key={cmd} className="rounded-xl border border-line-2 bg-surface px-3 py-2">
            <div className="break-words font-mono text-[12.5px] font-medium text-ink">{cmd}</div>
            <div className="rich mt-0.5 text-[13px] leading-snug text-ink-3">{what}</div>
          </div>
        ))}
      </div>
    </StepPanel>
  );
}

function ToolMap() {
  return (
    <Figure title="Where to look, and with what" steps={mapSteps}>
      {(step) => {
        const f = MAP_FOCUS[step];
        const st = (on: boolean) => (on ? ('active' as const) : ('normal' as const));
        return (
          <div className="mx-auto grid max-w-[940px] items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Machine>
              <Band label="user space" hint="processes" edge="top" tight active={f === 'proc' || f === 'logs'}>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  <Brick label="api" meta="2318" size="sm" state={st(f === 'proc' || f === 'logs')} />
                  <Brick label="postgres" meta="1187" size="sm" />
                  <div className="col-span-2 sm:col-span-1">
                    <Brick label="journald" meta="logs" size="sm" state={st(f === 'logs')} />
                  </div>
                </div>
              </Band>
              <Band label="kernel" hint="the kernel" shade={1} tight divider active={f === 'kernel'}>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <Brick label="scheduler" size="sm" state={st(f === 'cpu')} />
                  <Brick label="memory" size="sm" state={st(f === 'mem')} />
                  <Brick label="file system" size="sm" state={st(f === 'disk')} />
                  <Brick label="network" size="sm" state={st(f === 'net')} />
                </div>
              </Band>
              <Band label="hardware" shade={2} edge="bottom" tight divider>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <Brick label="CPU" meta="4 cores" size="sm" state={st(f === 'cpu')} />
                  <Brick label="RAM" meta="16 GB" size="sm" state={st(f === 'mem')} />
                  <Brick label="disk" meta="96 GB" size="sm" state={st(f === 'disk')} />
                  <Brick label="NIC" meta="eth0" size="sm" state={st(f === 'net')} />
                </div>
              </Band>
            </Machine>
            <div className="min-h-[250px]">
              <ToolList focus={f} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a slow server, solved                                     */
/* ------------------------------------------------------------------ */

type Key =
  | 'uptime'
  | 'top'
  | 'free'
  | 'df'
  | 'du'
  | 'ls'
  | 'lsof'
  | 'journal'
  | 'ss'
  | 'dmesg'
  | 'truncate'
  | 'df-after'
  | 'uptime-after';

interface CaseState {
  ran: Key[];
  fixed: boolean;
  last: Key | 'none';
}

const CASE_START: CaseState = { ran: [], fixed: false, last: 'none' };
const did = (s: CaseState, k: Key) => s.ran.includes(k);
const mark = (s: CaseState, k: Key, extra: Partial<CaseState> = {}): CaseState => ({
  ...s,
  ...extra,
  ran: s.ran.includes(k) ? s.ran : [...s.ran, k],
  last: k,
});

const OUT: Record<string, string[]> = {
  uptime: [' 10:42:17 up 23 days,  4:11,  1 user,  load average: 5.83, 5.12, 2.40'],
  uptimeAfter: [' 10:47:03 up 23 days,  4:16,  1 user,  load average: 1.12, 3.87, 2.71'],
  top: [
    'top - 10:42:19 up 23 days,  4:11,  1 user,  load average: 5.83, 5.12, 2.40',
    'Tasks: 187 total,   2 running, 185 sleeping,   0 stopped,   0 zombie',
    '%Cpu(s):  8.1 us,  6.0 sy,  0.0 ni, 46.2 id, 39.4 wa,  0.0 hi,  0.3 si,  0.0 st',
    'MiB Mem :  15898.4 total,    612.3 free,   3921.6 used,  11364.5 buff/cache',
    'MiB Swap:   4096.0 total,   4096.0 free,      0.0 used.  11976.8 avail Mem',
    '',
    '    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND',
    '   2318 api       20   0 2154312 812440  31204 D  14.3   5.0  41:27.10 api',
    '    412 root      20   0       0      0      0 D   2.7   0.0   3:02.88 jbd2/sda1-8',
    '   1187 postgres  20   0  218004  29440  27112 S   1.3   0.2   9:14.51 postgres',
  ],
  free: [
    '               total        used        free      shared  buff/cache   available',
    'Mem:            15Gi       3.8Gi       612Mi        52Mi        11Gi        11Gi',
    'Swap:          4.0Gi          0B       4.0Gi',
  ],
  df: [
    'Filesystem      Size  Used Avail Use% Mounted on',
    'tmpfs           1.6G  1.2M  1.6G   1% /run',
    '/dev/sda1        96G   88G  3.2G  97% /',
    'tmpfs           7.8G     0  7.8G   0% /dev/shm',
    '/dev/sda15      105M  6.1M   99M   6% /boot/efi',
  ],
  dfAfter: [
    'Filesystem      Size  Used Avail Use% Mounted on',
    'tmpfs           1.6G  1.2M  1.6G   1% /run',
    '/dev/sda1        96G   47G   45G  52% /',
    'tmpfs           7.8G     0  7.8G   0% /dev/shm',
    '/dev/sda15      105M  6.1M   99M   6% /boot/efi',
  ],
  du: [
    '8.0K\t/var/log/alternatives.log',
    '41G\t/var/log/api',
    '36K\t/var/log/apt',
    '1.1M\t/var/log/auth.log',
    '312K\t/var/log/dpkg.log',
    '1.2G\t/var/log/journal',
    '288K\t/var/log/kern.log',
    '2.4M\t/var/log/syslog',
  ],
  ls: [
    'total 41G',
    '-rw-r--r-- 1 api api 118M Mar  3 10:42 access.log',
    '-rw-r--r-- 1 api api  41G Mar  3 10:42 debug.log',
    '-rw-r--r-- 1 api api 2.1M Mar  3 10:41 error.log',
  ],
  lsof: [
    'COMMAND  PID USER   FD   TYPE DEVICE    SIZE/OFF    NODE NAME',
    'api     2318  api    4w   REG    8,1 44031520768 1310740 /var/log/api/debug.log',
  ],
  journal: [
    'Mar 03 09:11:58 prod-server-1 systemd[1]: Stopping api.service - API server...',
    'Mar 03 09:12:01 prod-server-1 systemd[1]: Stopped api.service - API server.',
    'Mar 03 09:12:04 prod-server-1 systemd[1]: Started api.service - API server.',
    'Mar 03 09:12:05 prod-server-1 api[2318]: config loaded: LOG_LEVEL=debug',
    'Mar 03 10:31:47 prod-server-1 api[2318]: WARN slow request GET /orders took 4.8s',
    'Mar 03 10:38:02 prod-server-1 api[2318]: WARN slow request POST /checkout took 7.2s',
  ],
  ss: [
    'State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
    'LISTEN 0      128          0.0.0.0:22        0.0.0.0:*     users:(("sshd",pid=640,fd=3))',
    'LISTEN 0      200        127.0.0.1:5432      0.0.0.0:*     users:(("postgres",pid=1187,fd=6))',
    'LISTEN 129    4096         0.0.0.0:8080      0.0.0.0:*     users:(("api",pid=2318,fd=9))',
  ],
};

const caseCommands: TermCommand<CaseState>[] = [
  {
    cmd: 'uptime',
    when: (s) => !did(s, 'uptime') || (s.fixed && !did(s, 'uptime-after')),
    run: (s) =>
      s.fixed ? { out: OUT.uptimeAfter, state: mark(s, 'uptime-after') } : { out: OUT.uptime, state: mark(s, 'uptime') },
  },
  {
    cmd: 'top -bn1 | head -10',
    match: (i) => i === 'top' || i === 'top -bn1' || i === 'top -bn1 | head -10',
    when: (s) => !did(s, 'top'),
    run: (s) => ({ out: OUT.top, state: mark(s, 'top') }),
  },
  {
    cmd: 'free -h',
    when: (s) => !did(s, 'free'),
    run: (s) => ({ out: OUT.free, state: mark(s, 'free') }),
  },
  {
    cmd: 'df -h',
    when: (s) => !did(s, 'df') || (s.fixed && !did(s, 'df-after')),
    run: (s) => (s.fixed ? { out: OUT.dfAfter, state: mark(s, 'df-after') } : { out: OUT.df, state: mark(s, 'df') }),
  },
  {
    cmd: 'sudo ss -tlnp',
    match: (i) => i === 'ss -tlnp' || i === 'sudo ss -tlnp',
    when: (s) => !did(s, 'ss'),
    run: (s) => ({ out: OUT.ss, state: mark(s, 'ss') }),
  },
  {
    cmd: "sudo dmesg -T | grep -iE 'error|oom'",
    when: (s) => did(s, 'top') && !did(s, 'dmesg'),
    run: (s) => ({ state: mark(s, 'dmesg') }),
  },
  {
    cmd: 'sudo du -sh /var/log/*',
    when: (s) => did(s, 'df') && !did(s, 'du'),
    run: (s) => ({ out: s.fixed ? OUT.du.map((l) => (l.startsWith('41G') ? '121M\t/var/log/api' : l)) : OUT.du, state: mark(s, 'du') }),
  },
  {
    cmd: 'ls -lh /var/log/api',
    when: (s) => did(s, 'du') && !did(s, 'ls'),
    run: (s) => ({
      out: s.fixed ? OUT.ls.map((l) => l.replace(' 41G Mar  3 10:42 debug.log', '  12K Mar  3 10:46 debug.log').replace('total 41G', 'total 121M')) : OUT.ls,
      state: mark(s, 'ls'),
    }),
  },
  {
    cmd: 'sudo lsof /var/log/api/debug.log',
    when: (s) => did(s, 'ls') && !did(s, 'lsof'),
    run: (s) => ({
      out: s.fixed ? OUT.lsof.map((l) => l.replace('44031520768', '      12288')) : OUT.lsof,
      state: mark(s, 'lsof'),
    }),
  },
  {
    cmd: 'journalctl -u api --since "2 hours ago"',
    match: (i) => /^(sudo )?journalctl -u api( |$)/.test(i),
    when: (s) => did(s, 'ls') && !did(s, 'journal'),
    run: (s) => ({ out: OUT.journal, state: mark(s, 'journal') }),
  },
  {
    cmd: 'sudo truncate -s 0 /var/log/api/debug.log',
    when: (s) => did(s, 'lsof') && !s.fixed,
    run: (s) => ({ state: mark(s, 'truncate', { fixed: true }) }),
  },
  {
    cmd: 'sudo rm /var/log/api/debug.log',
    hidden: true,
    run: () => ({
      out: [
        '# Careful! api still has this file open, so rm would only remove the name:',
        '# the 41 GB stays used until api closes it. Empty it with truncate instead.',
      ],
    }),
  },
];

type Status = { tone: Tone; text: string } | null;

function board(s: CaseState): { name: string; status: Status }[] {
  const d = (k: Key) => did(s, k);
  return [
    { name: 'CPU', status: d('top') ? { tone: 'ok', text: 'fine: 46% idle' } : null },
    { name: 'Memory', status: d('free') ? { tone: 'ok', text: 'fine: 11Gi available' } : null },
    {
      name: 'Disk space',
      status: s.fixed
        ? { tone: 'ok', text: 'fixed: space freed' }
        : d('du') || d('ls') || d('lsof')
          ? { tone: 'bad', text: '41 GB debug.log' }
          : d('df')
            ? { tone: 'warn', text: '97% full' }
            : null,
    },
    {
      name: 'Disk I/O',
      status: s.fixed && d('uptime-after')
        ? { tone: 'ok', text: 'calming down' }
        : d('top')
          ? { tone: 'warn', text: '39% iowait, tasks in D' }
          : null,
    },
    { name: 'Network', status: d('ss') ? { tone: 'ok', text: 'fine: api accepts slowly' } : null },
    { name: 'Logs', status: d('journal') ? { tone: 'bad', text: 'LOG_LEVEL=debug since 09:12' } : null },
  ];
}

const CASE_TEXT: Record<Key | 'none', (s: CaseState) => React.ReactNode> = {
  none: () => (
    <>
      Users say the API is slow. Don’t guess: start broad with <code>uptime</code>.
    </>
  ),
  uptime: () => (
    <>
      Load 5.83 on a 4-core box, and the 15-minute figure is only 2.40: something changed in the last half hour. What are
      the cores doing? Try <code>top</code>.
    </>
  ),
  top: () => (
    <>
      Not a CPU problem: the cores are 46% idle. But 39% of the time they wait for the disk (<code>wa</code>), and api is
      in state <b>D</b>. Suspect the disk.
    </>
  ),
  free: () => <>Memory is fine: 11 GiB available and no swap in use. Cross it off.</>,
  df: () => (
    <>
      The root disk is <b>97% full</b>. A nearly full disk gets slow, and at 100% every write fails. What’s using it?
    </>
  ),
  du: (s) => (s.fixed ? <>The api folder is small again.</> : <>/var/log/api holds <b>41 GB</b>. Look inside.</>),
  ls: (s) =>
    s.fixed ? (
      <>debug.log is tiny again.</>
    ) : (
      <>
        <b>debug.log</b>: 41 GB, and still being written (modified 10:42). Which process is writing it?
      </>
    ),
  lsof: (s) =>
    s.fixed ? (
      <>api still has the file open, and keeps writing to it, from the start.</>
    ) : (
      <>
        api (PID 2318) has it open for writing (<code>4w</code>). Deleting it wouldn’t free the space while api runs. Empty
        it with <code>truncate</code> instead.
      </>
    ),
  journal: () => (
    <>
      There’s the cause: the 09:12 deploy started api with <b>LOG_LEVEL=debug</b>. It has been writing gigabytes of logs,
      and the busy disk slows every request.
    </>
  ),
  ss: () => (
    <>
      The network is fine, but here’s a symptom: <b>129 connections</b> are waiting on port 8080 (<code>Recv-Q</code>)
      because api is too slow to accept them. A healthy server shows 0.
    </>
  ),
  dmesg: () => <>No output: no out-of-memory kills and no disk hardware errors. The disk is healthy, just overworked.</>,
  truncate: (s) =>
    did(s, 'journal') ? (
      <>
        Space is back. Now remove the cause: set LOG_LEVEL back to info, restart api, and add log rotation. Check with{' '}
        <code>df -h</code> and <code>uptime</code>.
      </>
    ) : (
      <>
        Space is back. But why did a log grow to 41 GB? Check the service’s own story:{' '}
        <code>journalctl -u api</code>.
      </>
    ),
  'df-after': () => <>52% used: the disk has room again.</>,
  'uptime-after': () => (
    <>
      The 1-minute load (1.12) has dropped well below the 5-minute one (3.87): the pressure is gone and the averages are
      catching up.
    </>
  ),
};

function CaseBoard({ s }: { s: CaseState }) {
  const rows = board(s);
  const solved = s.fixed && did(s, 'journal');
  return (
    <div className="flex h-full flex-col">
      <Group label="case board" icon={ClipboardList} dashed={false} className="w-full">
        <div className="mb-3 text-[13px] text-ink-2">
          <b>Symptom:</b> the API is slow.
        </div>
        <div className="grid gap-1.5">
          {rows.map((r) => (
            <div
              key={r.name}
              className="flex items-center justify-between gap-3 rounded-lg bg-surface-2/60 px-2.5 py-1.5 text-[13px]"
            >
              <span className={r.status ? 'text-ink' : 'text-ink-3'}>{r.name}</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={r.status?.text ?? 'unchecked'}
                  initial={{ opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="min-w-0"
                >
                  {r.status ? (
                    <Chip tone={r.status.tone}>{r.status.text}</Chip>
                  ) : (
                    <span className="font-mono text-[11px] text-ink-4">not checked</span>
                  )}
                </motion.span>
              </AnimatePresence>
            </div>
          ))}
        </div>
        <AnimatePresence initial={false}>
          {solved && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-[13px] leading-snug ${TONES.ok.border} ${TONES.ok.soft}`}
            >
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" />
              <span className="text-ink-2">
                <b className="text-ok">Solved.</b> Debug logging, left on by the 09:12 deploy, filled the disk and kept it
                busy. Every request waited on disk writes.
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </Group>
      <SceneLabel className="min-h-[4.5em]">{CASE_TEXT[s.last](s)}</SceneLabel>
    </div>
  );
}

function SlowServerCase() {
  const [state, setState] = useState<CaseState>(CASE_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="The API is slow. Find out why."
      kind="live"
      onReset={() => {
        setState(CASE_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Terminal
          key={session}
          title="alice@prod-server-1: ~"
          commands={caseCommands}
          state={state}
          onState={setState}
          height={330}
          intro={['# 10:42. Alerts: API responses are slow. You have a shell on the box.', '# Investigate with the suggested commands, or type your own.']}
        />
        <CaseBoard s={state} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function DebuggingToolkit() {
  return (
    <>
      <Lead>
        “The server is slow” is the most common complaint an engineer hears. Don’t guess and don’t restart things at random.
        Walk through the machine in a fixed order, from the whole box down to one process, and let a handful of commands
        tell you which resource is in trouble.
      </Lead>

      <h2>A map of where to look</h2>
      <p>
        Every slow server is short of something: CPU time, memory, disk space, disk speed or network capacity. The rest of
        this course showed where each lives. Here is the same machine, with the tool that answers each question:
      </p>

      <ToolMap />

      <p>
        For each resource, ask the same three questions. This checklist is known as the{' '}
        <Term def="A checklist by performance engineer Brendan Gregg: for every resource, check its Utilisation, Saturation and Errors.">
          USE method
        </Term>
        : how busy is it (<b>utilisation</b>), how much work is waiting for it (<b>saturation</b>), and is it reporting{' '}
        <b>errors</b>?
      </p>

      <Table
        head={['Resource', 'Utilisation', 'Saturation', 'Errors']}
        rows={[
          [
            'CPU',
            <span key="u"><code>top</code>: us + sy</span>,
            <span key="s">load per core; <code>vmstat</code> r</span>,
            <span key="e">rare</span>,
          ],
          [
            'Memory',
            <span key="u"><code>free -h</code>: available</span>,
            <span key="s">swapping: <code>vmstat</code> si/so</span>,
            <span key="e">OOM kills in <code>dmesg</code></span>,
          ],
          [
            'Disk I/O',
            <span key="u"><code>iostat -x</code>: %util</span>,
            <span key="s"><code>iostat</code> await; tasks in D; <code>wa</code></span>,
            <span key="e">I/O errors in <code>dmesg</code></span>,
          ],
          [
            'Disk space',
            <span key="u"><code>df -h</code>: Use%</span>,
            <span key="s">a full disk: 100%</span>,
            <span key="e">“No space left on device”</span>,
          ],
          [
            'Network',
            <span key="u"><code>ip -s link</code>: bytes</span>,
            <span key="s"><code>ss</code>: Recv-Q on listeners</span>,
            <span key="e"><code>ip -s link</code>: errors, drops</span>,
          ],
        ]}
      />

      <h2>A slow server, solved</h2>
      <p>
        Before typing anything, ask one question: <b>what changed?</b> A deploy, a config edit, a traffic spike, a cron
        job, a disk that has been filling for months. Most incidents start with a change, and timestamps in the logs and
        graphs are how you find it.
      </p>
      <p>
        Time to use the map. The API on this server got slow about half an hour ago. Work through it: start broad, cross
        off what’s healthy, and follow whatever looks wrong. The case board keeps track.
      </p>

      <SlowServerCase />

      <p>
        Notice how the clues pointed past each other. High load suggested CPU, but the CPUs were idle. The queue of
        waiting connections looked like a network problem, but it was a symptom: a slow app accepts slowly. Only by
        checking each resource in turn did the real chain appear:{' '}
        <b>a config change → huge debug logs → a full, busy disk → slow requests</b>.
      </p>

      <Warning title="Collect evidence before you restart">
        Restarting a service often makes the symptom go away, and with it every clue: the stuck threads, the D states, the
        open files. Take a minute first: save <code>top -bn1</code>, <code>ps aux</code> and the recent logs. Then restart if
        you must.
      </Warning>

      <h2>Zooming into one process</h2>
      <p>
        When one process is the suspect, three views tell you nearly everything: what state it’s in, what it’s asking the
        kernel for, and what it has open. Here they are for api. Note the <code>&lt;0.083117&gt;</code> at the end of each
        write: with <code>-T</code>, strace shows how long each call took. 83 ms to write one log line is the disk crying
        for help.
      </p>

      <CodeTabs
        tabs={[
          {
            label: 'its state',
            lang: 'text',
            code: `$ grep -E '^(State|VmRSS|Threads)' /proc/2318/status
State:  D (disk sleep)
VmRSS:    812440 kB
Threads:        24`,
          },
          {
            label: 'its system calls',
            lang: 'text',
            code: `$ sudo strace -f -T -s 64 -e trace=write -p 2318
strace: Process 2318 attached with 24 threads
[pid  2331] write(4, "2026-03-03T10:42:20.118Z DEBUG db query SELECT * FROM orders WHE"..., 412) = 412 <0.083117>
[pid  2335] write(4, "2026-03-03T10:42:20.201Z DEBUG cache miss key=user:8812:cart, lo"..., 377) = 377 <0.091544>
^Cstrace: Process 2318 detached`,
          },
          {
            label: 'its open files',
            lang: 'text',
            code: `$ sudo lsof -p 2318 | grep -E 'REG|TCP'
api     2318  api  txt    REG    8,1    18342104  786441 /srv/api/bin/api
api     2318  api    4w   REG    8,1 44031520768 1310740 /var/log/api/debug.log
api     2318  api    9u  IPv4  29871         0t0     TCP *:8080 (LISTEN)
api     2318  api   12u  IPv4 412207         0t0     TCP 10.0.0.5:8080->10.0.0.9:51234 (ESTABLISHED)`,
          },
        ]}
      />

      <p>
        And for the history, <code>journalctl</code> reads the system log: <code>-u</code> picks a service,{' '}
        <code>--since</code> a time window, <code>-p err</code> only errors, and <code>-f</code> follows new lines live.
        The kernel keeps its own log, which <code>dmesg -T</code> prints with readable timestamps.
      </p>

      <InProduction title="Commands show now; monitoring shows what changed">
        Everything in this lesson shows the present. A monitoring agent (OneUptime’s, or any other) records the same numbers
        every few seconds: load per core, available memory, disk use, I/O wait, error logs. Then “what changed at 09:12?” is
        one glance at a graph, and an alert at 85% disk arrives hours before the page at 100%.
      </InProduction>

      <Deeper title="When the basic tools aren’t enough: perf and eBPF">
        <p>
          <code>perf top</code> shows which functions, in your program or in the kernel, are burning CPU right now.{' '}
          <code>perf record -g -p PID</code> samples for a while so you can build a flame graph.
        </p>
        <p>
          eBPF tools run tiny, safe programs inside the kernel to measure things that no counter exposes. From the BCC
          collection (often packaged as <code>bpfcc-tools</code>): <code>biolatency</code> draws a histogram of disk I/O
          times, <code>execsnoop</code> prints every new process as it starts (great for catching short-lived cron jobs),
          and <code>opensnoop</code> prints every file opened. <code>bpftrace</code> lets you write your own one-liners.
        </p>
        <p>
          For a classic checklist, look up “Linux Performance Analysis in 60,000 Milliseconds” by Brendan Gregg and the
          Netflix performance team: ten commands, from <code>uptime</code> to <code>top</code>, that cover most first
          looks.
        </p>
      </Deeper>

      <Quiz
        question="top shows 5% us, 3% sy, 20% id and 72% wa, with several processes in state D. Where should you look next?"
        options={[
          'The CPUs: the server needs more cores.',
          'The disk: run iostat -x 1 and find out what is reading or writing so much.',
          'Memory: run free -h, because wa means swapping.',
          'The network: run ss -tlnp to look for stuck connections.',
        ]}
        answer={1}
        explain="High wa with tasks in state D means the CPUs are idle while work waits on disk I/O. The CPUs aren’t the bottleneck; the storage is. iostat shows how busy the disk is, and tools like iotop or the logs show who is hammering it."
      />

      <Takeaways
        items={[
          <>
            Work from the <b>whole machine</b> down: load and kernel log, then CPU, memory, disk and network, then one
            process and its logs.
          </>,
          <>
            For each resource ask the <b>USE</b> questions: how busy is it, is work queueing for it, and is it reporting
            errors?
          </>,
          <>
            Symptoms aren’t causes. High load, a full queue or slow requests are clues; follow the evidence until you reach
            the change that started it.
          </>,
        ]}
      />
    </>
  );
}
