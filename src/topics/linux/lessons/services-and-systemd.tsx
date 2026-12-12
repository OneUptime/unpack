import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircuitBoard, Cog, Cpu, HardDrive, Power, RotateCw, Server, Timer, type LucideIcon } from 'lucide-react';
import {
  Arrow,
  Button,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Meter,
  Node,
  Note,
  Quiz,
  SceneLabel,
  StatusDot,
  Table,
  Takeaways,
  Term,
  Terminal,
  Toggle,
  Warning,
  type TermCommand,
} from '../../../learn';
import { Eyebrow, Facts, StepPanel } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: from power button to PID 1                                */
/* ------------------------------------------------------------------ */

const bootSteps = [
  <>
    Power on. The <b>firmware</b> (UEFI, or BIOS on older machines) runs from a chip on the motherboard. It checks the
    hardware and looks for a bootloader on a disk.
  </>,
  <>
    The <b>bootloader</b>, usually GRUB, loads two files into memory: the <b>kernel</b> and a small starter filesystem,
    the <b>initramfs</b>. Then it jumps into the kernel.
  </>,
  <>
    The <b>kernel</b> starts the CPUs, memory and devices. A tiny program in the initramfs loads the drivers for the
    real root disk and mounts it.
  </>,
  <>
    Process 1 now runs <code>/sbin/init</code> from that disk: on most distributions, <b>systemd</b>. Every other
    process on the machine descends from it.
  </>,
  <>
    systemd reads its <b>unit files</b> and starts everything the boot <b>target</b> asks for: in parallel where it can,
    in dependency order where it must.
  </>,
  <>
    Logins work and the services answer. The firmware and bootloader are long gone; the kernel and <b>PID 1</b> stay
    until shutdown. About 13 seconds, end to end.
  </>,
];

interface Stage {
  key: string;
  icon: LucideIcon;
  label: string;
  sub: string;
  title: string;
  time?: string;
  facts: [React.ReactNode, React.ReactNode][];
}

const STAGES: Stage[] = [
  {
    key: 'firmware',
    icon: CircuitBoard,
    label: 'Firmware',
    sub: 'UEFI',
    title: 'Firmware',
    time: '4.5 s',
    facts: [
      ['lives in', 'a chip on the motherboard; in a cloud VM, the hypervisor provides it'],
      ['does', 'tests the hardware, then looks for a bootloader on the disks'],
      ['hands over', 'to the bootloader, read from the disk’s EFI partition'],
    ],
  },
  {
    key: 'loader',
    icon: HardDrive,
    label: 'Bootloader',
    sub: 'GRUB',
    title: 'Bootloader',
    time: '1.2 s',
    facts: [
      ['lives in', <><code>/boot/efi</code> and <code>/boot</code> on the disk</>],
      ['does', 'loads the kernel and the initramfs into memory'],
      ['passes on', <>kernel options, such as <code>root=UUID=… ro quiet</code></>],
    ],
  },
  {
    key: 'kernel',
    icon: Cpu,
    label: 'Linux kernel',
    sub: '+ initramfs',
    title: 'Kernel',
    time: '1.9 s',
    facts: [
      ['file', <code className="[overflow-wrap:anywhere]">/boot/vmlinuz-6.8.0-45-generic</code>],
      ['does', 'starts the CPUs, memory and drivers, then mounts the real root filesystem'],
      ['hands over', <>to <code>/sbin/init</code>, as process 1</>],
    ],
  },
  {
    key: 'init',
    icon: Cog,
    label: 'systemd',
    sub: 'PID 1',
    title: 'PID 1',
    facts: [
      ['file', <><code>/sbin/init</code>, a link to systemd</>],
      ['does', 'reads unit files, starts them in order, restarts the ones that die'],
      ['if it dies', 'the kernel panics: PID 1 must never exit'],
    ],
  },
  {
    key: 'services',
    icon: Server,
    label: 'Services',
    sub: 'sshd, nginx, api…',
    title: 'Services',
    time: '5.1 s',
    facts: [
      ['goal', <><code>multi-user.target</code> on a server, <code>graphical.target</code> on a desktop</>],
      ['order', 'logging and disks, then the network, then sshd, databases and apps'],
      ['how', 'in parallel, wherever no dependency says otherwise'],
    ],
  },
];

const BOOT_TIMES: [string, number][] = [
  ['firmware', 4.5],
  ['bootloader', 1.2],
  ['kernel', 1.9],
  ['systemd and services', 5.1],
];

function StageFacts({ stage }: { stage: Stage }) {
  return (
    <>
      <Facts rows={stage.facts} keyWidth={84} />
      <div className="mt-3 flex min-h-[22px] flex-wrap gap-1.5">
        {stage.time ? (
          <Chip icon={Timer}>about {stage.time} on this machine</Chip>
        ) : (
          <Chip>its own start-up is counted with the services</Chip>
        )}
      </div>
    </>
  );
}

function BootSummary() {
  const total = BOOT_TIMES.reduce((t, [, s]) => t + s, 0);
  return (
    <>
      <div className="grid gap-3 rounded-xl border border-line-2 bg-surface p-3.5">
        {BOOT_TIMES.map(([label, s], i) => (
          <Meter
            key={label}
            label={label}
            value={s}
            max={total}
            tone={i === BOOT_TIMES.length - 1 ? 'accent' : 'neutral'}
            format={(v) => `${v.toFixed(1)} s`}
            height={6}
          />
        ))}
      </div>
      <div className="mt-3 text-[12.5px] leading-snug text-ink-3">
        <code className="font-mono text-ink-2">systemd-analyze</code> reports these times for the last boot.
      </div>
    </>
  );
}

function BootChain() {
  return (
    <Figure title="From power button to running services" steps={bootSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[820px] items-center gap-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
          <div className="mx-auto flex w-full max-w-[280px] flex-col items-stretch">
            {STAGES.map((s, i) => (
              <React.Fragment key={s.key}>
                {i > 0 && (
                  <div className="flex justify-center">
                    <Arrow dir="down" length={18} active={step >= i} flow={step === i} dashed={step < i} />
                  </div>
                )}
                <Node
                  icon={s.icon}
                  label={s.label}
                  sub={s.sub}
                  size="sm"
                  active={step === i}
                  ghost={step < i}
                  dim={i < 2 && step > i}
                />
              </React.Fragment>
            ))}
          </div>
          <StepPanel id={step} title={step < STAGES.length ? STAGES[step].title : 'Where the 13 seconds went'}>
            {step < STAGES.length ? <StageFacts stage={STAGES[step]} /> : <BootSummary />}
          </StepPanel>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: Requires= versus After=                                   */
/* ------------------------------------------------------------------ */

type SegKind = 'waiting' | 'starting' | 'running' | 'failed';

interface Seg {
  from: number;
  to: number;
  kind: SegKind;
}

/** Seconds until postgresql accepts connections. */
const PG_READY = 1.6;
/** How long after starting the API tries the database. */
const API_CONNECT = 0.3;
/** Length of the time axis, in seconds. */
const SPAN = 4;
/** Real seconds of animation per simulated second. */
const PACE = 0.45;

const SEG_CLASS: Record<SegKind, string> = {
  waiting: 'border border-dashed border-line-3 bg-surface',
  starting: 'border border-info-line bg-info-soft',
  running: 'bg-ok',
  failed: 'bg-bad',
};

function planStart(requires: boolean, after: boolean) {
  const pgStarts = requires;
  const waits = pgStarts && after;
  const apiStart = waits ? PG_READY : 0;
  const ok = pgStarts && apiStart + API_CONNECT >= PG_READY;
  const pg: Seg[] = pgStarts
    ? [
        { from: 0, to: PG_READY, kind: 'starting' },
        { from: PG_READY, to: SPAN, kind: 'running' },
      ]
    : [];
  const api: Seg[] = [
    ...(waits ? [{ from: 0, to: PG_READY, kind: 'waiting' as const }] : []),
    { from: apiStart, to: apiStart + API_CONNECT, kind: 'starting' },
    ok
      ? { from: apiStart + API_CONNECT, to: SPAN, kind: 'running' }
      : { from: apiStart + API_CONNECT, to: apiStart + API_CONNECT + 0.14, kind: 'failed' },
  ];
  return { pg, api, ok, pgStarts };
}

function Lane({
  name,
  note,
  noteTone,
  segs,
  run,
}: {
  name: string;
  note: string;
  noteTone: 'ok' | 'bad' | 'muted';
  segs: Seg[];
  run: string;
}) {
  const noteCls = { ok: 'text-ok', bad: 'text-bad', muted: 'text-ink-4' }[noteTone];
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 font-mono text-[11.5px]">
        <span className="font-medium text-ink">{name}</span>
        <span className={noteCls}>{note}</span>
      </div>
      <div className="relative h-7 overflow-hidden rounded-lg border border-line bg-surface-2">
        {segs.length === 0 && (
          <span className="absolute inset-0 grid place-items-center font-mono text-[11px] text-ink-4">not started</span>
        )}
        {segs.map((s, i) => (
          <motion.div
            key={`${run}-${i}`}
            className={`absolute inset-y-[5px] rounded-[5px] ${SEG_CLASS[s.kind]}`}
            style={{ left: `${(s.from / SPAN) * 100}%` }}
            initial={{ width: '0%' }}
            animate={{ width: `${((s.to - s.from) / SPAN) * 100}%` }}
            transition={{ delay: s.from * PACE, duration: (s.to - s.from) * PACE, ease: 'linear' }}
          />
        ))}
      </div>
    </div>
  );
}

function TimeAxis() {
  return (
    <div className="relative mt-1.5 h-4 font-mono text-[10px] text-ink-4">
      {[0, 1, 2, 3, 4].map((t) => (
        <span
          key={t}
          className={`tabular absolute top-0 whitespace-nowrap ${t === 0 ? '' : t === SPAN ? '-translate-x-full' : '-translate-x-1/2'}`}
          style={{ left: `${(t / SPAN) * 100}%` }}
        >
          {t} s
        </span>
      ))}
    </div>
  );
}

const LEGEND: [SegKind, string][] = [
  ['waiting', 'waiting'],
  ['starting', 'starting'],
  ['running', 'running'],
  ['failed', 'failed'],
];

const ORDER_OUTCOME: Record<'none' | 'after' | 'requires' | 'both', React.ReactNode> = {
  none: (
    <>
      Nothing asks for <b>postgresql</b>, so it stays stopped. api starts alone, can’t reach the database and exits:{' '}
      <b>failed</b>.
    </>
  ),
  after: (
    <>
      <code>After=</code> only orders units that are starting anyway. Nothing pulls postgresql in, so api starts alone and{' '}
      <b>fails</b>.
    </>
  ),
  requires: (
    <>
      <code>Requires=</code> pulls postgresql in, but with no order both start at once. api asks for the database before
      it’s ready and <b>fails</b>.
    </>
  ),
  both: (
    <>
      <code>Requires=</code> starts postgresql, <code>After=</code> makes api <b>wait</b> until it’s up. api connects
      first time: <b>active (running)</b>.
    </>
  ),
};

function OrderingLab() {
  const [requires, setRequires] = useState(false);
  const [after, setAfter] = useState(false);
  const [run, setRun] = useState(0);
  const p = planStart(requires, after);
  const runKey = `${run}-${requires ? 1 : 0}${after ? 1 : 0}`;
  const outcome = requires ? (after ? 'both' : 'requires') : after ? 'after' : 'none';
  const code = [
    '[Unit]',
    'Description=Orders API',
    `${requires ? '' : '# '}Requires=postgresql.service`,
    `${after ? '' : '# '}After=postgresql.service`,
  ].join('\n');

  return (
    <Figure
      title="Who starts first? Requires= and After="
      kind="sim"
      onReset={() => {
        setRequires(false);
        setAfter(false);
        setRun((n) => n + 1);
      }}
      controls={
        <Controls>
          <Toggle
            label={<span className="font-mono text-[12.5px]">Requires=postgresql.service</span>}
            checked={requires}
            onChange={setRequires}
          />
          <Toggle
            label={<span className="font-mono text-[12.5px]">After=postgresql.service</span>}
            checked={after}
            onChange={setAfter}
          />
          <Button size="sm" variant="secondary" icon={RotateCw} onClick={() => setRun((n) => n + 1)}>
            Run it again
          </Button>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] items-start gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <Eyebrow>api.service</Eyebrow>
          <CodeCard
            code={code}
            lang="ini"
            highlight={[requires ? 3 : 0, after ? 4 : 0].filter(Boolean)}
            dim={[requires ? 0 : 3, after ? 0 : 4].filter(Boolean)}
          />
        </div>
        <div>
          <div className="mb-3 font-mono text-[11.5px] text-ink-3">
            $ sudo systemctl start api <span className="text-ink-4"># postgresql is stopped</span>
          </div>
          <div className="grid gap-3">
            <Lane
              name="postgresql.service"
              note={p.pgStarts ? `ready after ${PG_READY} s` : 'stays stopped'}
              noteTone={p.pgStarts ? 'ok' : 'muted'}
              segs={p.pg}
              run={runKey}
            />
            <Lane
              name="api.service"
              note={p.ok ? 'active (running)' : 'failed: connection refused'}
              noteTone={p.ok ? 'ok' : 'bad'}
              segs={p.api}
              run={runKey}
            />
          </div>
          <TimeAxis />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
            {LEGEND.map(([kind, label]) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-4 rounded-[3px] ${SEG_CLASS[kind]}`} />
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
      <SceneLabel className="mx-auto min-h-[3.2em] max-w-[620px]">{ORDER_OUTCOME[outcome]}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: drive a service from the shell                            */
/* ------------------------------------------------------------------ */

const HOST = 'prod-server-1';
/** The lab’s clock starts at 10:42:00. */
const CLOCK_BASE = 10 * 3600 + 42 * 60;

const UNIT_FILE = `[Unit]
Description=Orders API
Wants=network-online.target
After=network-online.target postgresql.service
Requires=postgresql.service

[Service]
User=api
ExecStart=/srv/api/bin/api --port 8080
Restart=on-failure
RestartSec=2

[Install]
WantedBy=multi-user.target`;

interface Entry {
  t: number;
  boot: number;
  who: 'systemd' | 'api';
  pid?: number;
  msg: string;
}

type Last =
  | 'none'
  | 'cat'
  | 'status'
  | 'start'
  | 'already'
  | 'crash'
  | 'term'
  | 'denied'
  | 'nosuch'
  | 'needroot'
  | 'journal'
  | 'enable'
  | 'enable-now'
  | 'noop-enable'
  | 'disable'
  | 'noop-disable'
  | 'reboot'
  | 'stop'
  | 'noop-stop'
  | 'restart'
  | 'is';

interface Svc {
  /** Seconds since 10:42:00. */
  clock: number;
  boot: number;
  active: boolean;
  enabled: boolean;
  pid: number;
  /** When the current process started, or when the service stopped. */
  since: number;
  /** When it was last started by hand or at boot: status shows the log from here. */
  activated: number;
  /** Inactive because it exited or was stopped during this boot. */
  exited: boolean;
  /** The current process was started by systemd during boot, not by hand. */
  byBoot: boolean;
  restarts: number;
  crashes: number;
  started: boolean;
  nextPid: number;
  log: Entry[];
  last: Last;
}

const SVC_START: Svc = {
  clock: 0,
  boot: 0,
  active: false,
  enabled: false,
  pid: 0,
  since: 0,
  activated: 0,
  exited: false,
  byBoot: false,
  restarts: 0,
  crashes: 0,
  started: false,
  nextPid: 4211,
  log: [],
  last: 'none',
};

function hms(t: number) {
  const s = CLOCK_BASE + t;
  return [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

function ago(sec: number) {
  if (sec < 60) return `${sec}s ago`;
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return r ? `${m}min ${r}s ago` : `${m}min ago`;
}

/** A stable, made-up 128-bit boot ID for each boot. */
function bootId(n: number) {
  let x = (0x9e3779b9 ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0;
  let out = '';
  for (let i = 0; i < 32; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    out += ((x >>> 16) & 15).toString(16);
  }
  return out;
}

const fmtEntry = (e: Entry) =>
  `Mar 05 ${hms(e.t)} ${HOST} ${e.who === 'systemd' ? 'systemd[1]' : `api[${e.pid}]`}: ${e.msg}`;

/** journalctl prints a “-- Boot … --” line wherever the boot changes between two entries. */
function renderJournal(entries: Entry[]): string[] {
  const out: string[] = [];
  entries.forEach((e, i) => {
    if (i > 0 && entries[i - 1].boot !== e.boot) out.push(`-- Boot ${bootId(e.boot)} --`);
    out.push(fmtEntry(e));
  });
  return out;
}

function startedLines(boot: number, t: number, pid: number): Entry[] {
  return [
    { t, boot, who: 'systemd', msg: 'Started api.service - Orders API.' },
    { t, boot, who: 'api', pid, msg: 'listening on :8080' },
  ];
}

function stopLines(s: Svc, t: number): Entry[] {
  return [
    { t, boot: s.boot, who: 'systemd', msg: 'Stopping api.service - Orders API...' },
    { t, boot: s.boot, who: 'api', pid: s.pid, msg: 'received SIGTERM, shutting down' },
    { t, boot: s.boot, who: 'systemd', msg: 'api.service: Deactivated successfully.' },
    { t, boot: s.boot, who: 'systemd', msg: 'Stopped api.service - Orders API.' },
  ];
}

function startSvc(s: Svc, last: Last): Svc {
  const t = s.clock + 1;
  const pid = s.nextPid;
  return {
    ...s,
    clock: t + 1,
    active: true,
    pid,
    since: t,
    activated: t,
    exited: false,
    byBoot: false,
    restarts: 0,
    started: true,
    nextPid: pid + 79,
    log: [...s.log, ...startedLines(s.boot, t, pid)],
    last,
  };
}

function statusLines(s: Svc): string[] {
  const loaded = `     Loaded: loaded (/etc/systemd/system/api.service; ${s.enabled ? 'enabled' : 'disabled'}; preset: enabled)`;
  const recent = s.log
    .filter((e) => e.boot === s.boot && e.t >= s.activated)
    .slice(-10)
    .map(fmtEntry);
  const tail = recent.length ? ['', ...recent] : [];
  if (s.active) {
    return [
      '● api.service - Orders API',
      loaded,
      `     Active: active (running) since Thu 2026-03-05 ${hms(s.since)} UTC; ${ago(s.clock - s.since)}`,
      `   Main PID: ${s.pid} (api)`,
      '      Tasks: 9 (limit: 4557)',
      '     Memory: 38.2M',
      '        CPU: 312ms',
      '     CGroup: /system.slice/api.service',
      `             └─${s.pid} /srv/api/bin/api --port 8080`,
      ...tail,
    ];
  }
  if (s.exited) {
    return [
      '○ api.service - Orders API',
      loaded,
      `     Active: inactive (dead) since Thu 2026-03-05 ${hms(s.since)} UTC; ${ago(s.clock - s.since)}`,
      `   Main PID: ${s.pid} (code=exited, status=0/SUCCESS)`,
      '        CPU: 344ms',
      ...tail,
    ];
  }
  return ['○ api.service - Orders API', loaded, '     Active: inactive (dead)'];
}

const unitRe = (verb: string) => new RegExp(`^(sudo )?systemctl ${verb} api(\\.service)?$`);
const JOURNAL_RE = /^(sudo )?journalctl -u api(\.service)?((?: -n \d+| -b| -e| --no-pager)*)$/;
const KILL_RE = /^(sudo )?kill(?: -(9|KILL|SIGKILL|15|TERM|SIGTERM)| -s (KILL|SIGKILL|TERM|SIGTERM))? (\d+)$/;
const SYMLINK = '/etc/systemd/system/multi-user.target.wants/api.service';

/** Changing a unit needs root. Without sudo, polkit refuses outside an interactive session. */
const needRoot = (s: Svc, verb: string) => ({
  out: `Failed to ${verb} api.service: Interactive authentication required.`,
  error: true,
  state: { ...s, last: 'needroot' as Last },
});

function labCommands(cur: Svc): TermCommand<Svc>[] {
  return [
    {
      cmd: 'systemctl cat api',
      match: (i) => /^(sudo )?systemctl cat api(\.service)?$/.test(i),
      when: (s) => !s.started,
      run: (s) => ({
        out: `# /etc/systemd/system/api.service\n${UNIT_FILE}`,
        state: { ...s, clock: s.clock + 2, last: 'cat' },
      }),
    },
    {
      cmd: 'systemctl status api',
      match: (i) => /^(sudo )?systemctl status api(\.service)?( --no-pager)?$/.test(i),
      run: (s) => {
        const next: Svc = { ...s, clock: s.clock + 2, last: 'status' };
        return { out: statusLines(next), state: next };
      },
    },
    {
      cmd: 'sudo systemctl start api',
      match: (i) => unitRe('start').test(i),
      when: (s) => !s.active && (s.boot === 0 || s.enabled),
      run: (s, input) => {
        if (!input.startsWith('sudo ')) return needRoot(s, 'start');
        if (s.active) return { state: { ...s, clock: s.clock + 1, last: 'already' } };
        return { state: startSvc(s, 'start') };
      },
    },
    {
      cmd: 'sudo systemctl enable --now api',
      match: (i) => /^(sudo )?systemctl enable (--now api|api --now)(\.service)?$/.test(i),
      when: (s) => !s.enabled && s.boot > 0,
      run: (s, input) => {
        if (!input.startsWith('sudo ')) return needRoot(s, 'enable');
        if (s.enabled && s.active) return { state: { ...s, last: 'noop-enable' as Last } };
        const out = s.enabled ? [] : [`Created symlink ${SYMLINK} → /etc/systemd/system/api.service.`];
        const linked: Svc = { ...s, enabled: true };
        if (linked.active) return { out, state: { ...linked, clock: linked.clock + 1, last: 'enable' } };
        return { out, state: startSvc(linked, 'enable-now') };
      },
    },
    {
      cmd: `sudo kill -9 ${cur.pid}`,
      match: (i) => KILL_RE.test(i),
      when: (s) => s.active,
      run: (s, input) => {
        const m = input.match(KILL_RE);
        if (!m) return { out: 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid', error: true };
        const sudo = !!m[1];
        const sig = m[2] ?? m[3] ?? 'TERM';
        const pid = Number(m[4]);
        if (!s.active || pid !== s.pid) {
          return {
            out: sudo ? `kill: (${pid}): No such process` : `bash: kill: (${pid}) - No such process`,
            error: true,
            state: { ...s, last: 'nosuch' },
          };
        }
        if (!sudo) return { out: `bash: kill: (${pid}) - Operation not permitted`, error: true, state: { ...s, last: 'denied' } };
        const t = s.clock + 1;
        if (/^(9|KILL|SIGKILL)$/.test(sig)) {
          const newPid = s.nextPid;
          const n = s.restarts + 1;
          const lines: Entry[] = [
            { t, boot: s.boot, who: 'systemd', msg: 'api.service: Main process exited, code=killed, status=9/KILL' },
            { t, boot: s.boot, who: 'systemd', msg: "api.service: Failed with result 'signal'." },
            { t: t + 2, boot: s.boot, who: 'systemd', msg: `api.service: Scheduled restart job, restart counter is at ${n}.` },
            ...startedLines(s.boot, t + 2, newPid),
          ];
          return {
            state: {
              ...s,
              clock: t + 3,
              pid: newPid,
              since: t + 2,
              restarts: n,
              crashes: s.crashes + 1,
              nextPid: newPid + 79,
              log: [...s.log, ...lines],
              last: 'crash',
            },
          };
        }
        const lines: Entry[] = [
          { t, boot: s.boot, who: 'api', pid: s.pid, msg: 'received SIGTERM, shutting down' },
          { t, boot: s.boot, who: 'systemd', msg: 'api.service: Deactivated successfully.' },
        ];
        return {
          state: { ...s, clock: t + 1, active: false, exited: true, since: t, log: [...s.log, ...lines], last: 'term' },
        };
      },
    },
    {
      cmd: 'journalctl -u api -n 10',
      match: (i) => JOURNAL_RE.test(i),
      when: (s) => s.started,
      run: (s, input) => {
        const flags = input.match(JOURNAL_RE)?.[3] ?? '';
        let entries = s.log;
        if (/ -b/.test(flags)) entries = entries.filter((e) => e.boot === s.boot);
        const n = flags.match(/ -n (\d+)/);
        if (n) entries = entries.slice(-Number(n[1]));
        return {
          out: entries.length ? renderJournal(entries) : ['-- No entries --'],
          state: { ...s, clock: s.clock + 3, last: 'journal' },
        };
      },
    },
    {
      cmd: 'sudo reboot',
      match: (i) => /^(sudo )?(reboot|systemctl reboot|shutdown -r now)$/.test(i),
      when: (s) => s.started,
      run: (s, input) => {
        if (!input.startsWith('sudo ')) {
          return {
            out: 'Call to Reboot failed: Interactive authentication required.',
            error: true,
            state: { ...s, last: 'needroot' },
          };
        }
        const t = s.clock + 1;
        const down = s.active ? stopLines(s, t) : [];
        const boot = s.boot + 1;
        const tb = t + 48;
        const pid = 731 + boot * 4;
        const up = s.enabled ? startedLines(boot, tb, pid) : [];
        return {
          out: [`Connection to ${HOST} closed by remote host.`, '# The server reboots. A minute later you are logged in again.'],
          state: {
            ...s,
            clock: tb + 14,
            boot,
            active: s.enabled,
            pid: s.enabled ? pid : s.pid,
            since: tb,
            activated: tb,
            exited: false,
            byBoot: s.enabled,
            restarts: 0,
            nextPid: 1342 + boot * 3,
            log: [...s.log, ...down, ...up],
            last: 'reboot',
          },
        };
      },
    },
    {
      cmd: 'sudo systemctl stop api',
      match: (i) => unitRe('stop').test(i),
      when: (s) => s.active && s.enabled,
      run: (s, input) => {
        if (!input.startsWith('sudo ')) return needRoot(s, 'stop');
        if (!s.active) return { state: { ...s, last: 'noop-stop' } };
        const t = s.clock + 1;
        return {
          state: { ...s, clock: t + 1, active: false, exited: true, since: t, log: [...s.log, ...stopLines(s, t)], last: 'stop' },
        };
      },
    },
    {
      cmd: 'sudo systemctl enable api',
      hidden: true,
      match: (i) => unitRe('enable').test(i),
      run: (s, input) => {
        if (!input.startsWith('sudo ')) return needRoot(s, 'enable');
        if (s.enabled) return { state: { ...s, last: 'noop-enable' } };
        return {
          out: `Created symlink ${SYMLINK} → /etc/systemd/system/api.service.`,
          state: { ...s, clock: s.clock + 1, enabled: true, last: 'enable' },
        };
      },
    },
    {
      cmd: 'sudo systemctl disable api',
      hidden: true,
      match: (i) => unitRe('disable').test(i),
      run: (s, input) => {
        if (!input.startsWith('sudo ')) return needRoot(s, 'disable');
        if (!s.enabled) return { state: { ...s, last: 'noop-disable' } };
        return { out: `Removed "${SYMLINK}".`, state: { ...s, clock: s.clock + 1, enabled: false, last: 'disable' } };
      },
    },
    {
      cmd: 'sudo systemctl restart api',
      hidden: true,
      match: (i) => unitRe('restart').test(i),
      run: (s, input) => {
        if (!input.startsWith('sudo ')) return needRoot(s, 'restart');
        const t = s.clock + 1;
        const down = s.active ? stopLines(s, t) : [];
        return { state: startSvc({ ...s, clock: t, log: [...s.log, ...down] }, 'restart') };
      },
    },
    {
      cmd: 'systemctl is-active api',
      hidden: true,
      match: (i) => /^(sudo )?systemctl is-active api(\.service)?$/.test(i),
      run: (s) => ({ out: s.active ? 'active' : 'inactive', state: { ...s, last: 'is' } }),
    },
    {
      cmd: 'systemctl is-enabled api',
      hidden: true,
      match: (i) => /^(sudo )?systemctl is-enabled api(\.service)?$/.test(i),
      run: (s) => ({ out: s.enabled ? 'enabled' : 'disabled', state: { ...s, last: 'is' } }),
    },
  ];
}

function statusText(s: Svc): React.ReactNode {
  if (s.active && s.restarts > 0) {
    return (
      <>
        Still <b>active</b>, but with a new PID and <b>restart counter {s.restarts}</b>: systemd replaced the process
        that died.
      </>
    );
  }
  if (s.active && s.byBoot) {
    return (
      <>
        Running since the boot, and nobody logged in to start it: it’s <b>enabled</b>, so systemd started it on its own.
      </>
    );
  }
  if (s.active) {
    return s.enabled ? (
      <>
        <b>● active (running)</b> and <b>enabled</b>: running now, and it will start again at every boot.
      </>
    ) : (
      <>
        <b>● active (running)</b>, with its PID, memory and latest log lines. But the Loaded line says <b>disabled</b>:
        nothing will start it after a reboot.
      </>
    );
  }
  if (s.exited) {
    return (
      <>
        <b>inactive (dead)</b> since it stopped, after a clean exit: <code>status=0/SUCCESS</code>. Nothing will restart
        it.
      </>
    );
  }
  if (s.enabled) {
    return (
      <>
        <b>inactive (dead)</b> but <b>enabled</b>: it will start at the next boot. <code>sudo systemctl start api</code>{' '}
        starts it now.
      </>
    );
  }
  if (s.boot > 0 && s.started) {
    return (
      <>
        <b>inactive (dead)</b> after the reboot. It was started by hand but never <b>enabled</b>, so nothing started it
        this time.
      </>
    );
  }
  return (
    <>
      <b>○ inactive (dead)</b>: loaded, but not running. And <b>disabled</b>: it won’t start at boot either.
    </>
  );
}

function labText(s: Svc): React.ReactNode {
  switch (s.last) {
    case 'none':
      return <>The API is installed but stopped. Read its unit file and check its status, then start it.</>;
    case 'cat':
      return (
        <>
          Run <code>/srv/api/bin/api</code> as user <b>api</b>, restart it <b>on failure</b>, and, once enabled, start it
          with <b>multi-user.target</b> at boot.
        </>
      );
    case 'status':
      return statusText(s);
    case 'start':
      return s.enabled ? (
        <>
          systemd started the API as a child of <b>PID 1</b>. It’s running <b>now</b>, and enabled for every boot.
        </>
      ) : (
        <>
          systemd started the API as a child of <b>PID 1</b>. It’s running <b>now</b>, but nothing says it should start at
          boot.
        </>
      );
    case 'already':
      return <>It’s already running, so <code>start</code> did nothing.</>;
    case 'crash':
      return (
        <>
          SIGKILL ended the process. systemd saw its child die, waited <b>RestartSec=2</b> and started a fresh one:{' '}
          <b>PID {s.pid}</b>.
        </>
      );
    case 'term':
      return (
        <>
          SIGTERM counts as a <b>clean</b> exit, so <code>Restart=on-failure</code> leaves it stopped.{' '}
          <code>Restart=always</code> would bring it back.
        </>
      );
    case 'denied':
      return (
        <>
          The API runs as user <b>api</b>, so alice may not send it signals. Add <code>sudo</code>.
        </>
      );
    case 'nosuch':
      return (
        <>
          No process has that PID. <code>systemctl status api</code> shows the current one.
        </>
      );
    case 'needroot':
      return (
        <>
          Changing services and rebooting need root: add <code>sudo</code>. Reading status and logs doesn’t.
        </>
      );
    case 'journal':
      return (
        <>
          systemd’s own messages and the API’s output, in one place: the <b>journal</b>, tagged with the unit and the PID
          that wrote each line.
        </>
      );
    case 'enable':
      return (
        <>
          <code>enable</code> created a symlink in <b>multi-user.target.wants</b>: api now starts at every boot. It didn’t
          start or stop anything now.
        </>
      );
    case 'enable-now':
      return (
        <>
          <code>enable --now</code> does both jobs: it starts api <b>now</b> and links it into the boot, so it starts{' '}
          <b>every time</b>.
        </>
      );
    case 'noop-enable':
      return <>Already enabled: nothing to do.</>;
    case 'disable':
      return <>The symlink is gone, so api won’t start at the next boot. It keeps running for now.</>;
    case 'noop-disable':
      return <>It isn’t enabled, so there was nothing to disable.</>;
    case 'reboot':
      return s.enabled ? (
        <>
          The server rebooted and systemd started the API during boot, because it’s <b>enabled</b>. No one had to log in.
        </>
      ) : (
        <>
          The server rebooted, and the API is <b>not running</b>. It was started by hand but never <b>enabled</b>, so
          nothing started it.
        </>
      );
    case 'stop':
      return (
        <>
          <code>stop</code> sent SIGTERM and the API exited cleanly. A stop you asked for is never restarted, whatever{' '}
          <code>Restart=</code> says.
        </>
      );
    case 'noop-stop':
      return <>It wasn’t running, so there was nothing to stop.</>;
    case 'restart':
      return <>A restart is a stop and a start: same unit, fresh process, new PID.</>;
    case 'is':
      return (
        <>
          Quick yes/no checks for scripts: <code>is-active</code> for now, <code>is-enabled</code> for boot.
        </>
      );
  }
}

function StateTile({ title, on, value, hint, focus }: { title: string; on: boolean; value: string; hint: string; focus: boolean }) {
  return (
    <div
      className={[
        'rounded-xl border px-3 py-2.5 transition-colors duration-300',
        focus ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">{title}</div>
      <div className="mt-1.5 flex items-center gap-2">
        <StatusDot status={on ? 'ok' : 'idle'} />
        <span className="font-mono text-[13.5px] font-semibold text-ink">{value}</span>
      </div>
      <div className="mt-1 font-mono text-[10.5px] text-ink-4">{hint}</div>
    </div>
  );
}

const NOW_EVENTS: Last[] = ['start', 'crash', 'term', 'stop', 'restart', 'enable-now', 'reboot'];
const BOOT_EVENTS: Last[] = ['enable', 'disable', 'enable-now', 'reboot'];

function ServiceScene({ s }: { s: Svc }) {
  return (
    <div className="flex h-full flex-col">
      <Group label="api.service" icon={Cog} dashed={false} className="w-full">
        <div className="grid grid-cols-2 gap-2.5">
          <StateTile
            title="Running now"
            on={s.active}
            value={s.active ? 'active' : 'inactive'}
            hint="start · stop"
            focus={NOW_EVENTS.includes(s.last)}
          />
          <StateTile
            title="At boot"
            on={s.enabled}
            value={s.enabled ? 'enabled' : 'disabled'}
            hint="enable · disable"
            focus={BOOT_EVENTS.includes(s.last)}
          />
        </div>

        <div className="mt-4">
          <Eyebrow>its process</Eyebrow>
          <div className="grid gap-1 rounded-xl border border-line-2 bg-surface p-1.5 font-mono text-[12px]">
            <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-ink-2">
              <span>systemd</span>
              <span className="tabular text-ink-3">PID 1</span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              {s.active ? (
                <motion.div
                  key={`${s.boot}-${s.pid}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.22 }}
                  className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1 ${s.last === 'crash' ? 'bg-accent-soft' : ''}`}
                >
                  <span className="text-ink">
                    <span className="text-ink-4">└ </span>api
                  </span>
                  <span className="tabular font-semibold text-accent-ink">PID {s.pid}</span>
                </motion.div>
              ) : (
                <motion.div
                  key="none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-lg px-2 py-1 text-ink-4"
                >
                  └ no api process
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip tone={s.restarts > 0 ? 'warn' : 'neutral'} icon={RotateCw}>
            restarts: {s.restarts}
          </Chip>
          <Chip icon={Power}>boot #{s.boot + 1}</Chip>
        </div>
      </Group>
      <SceneLabel className="min-h-[4.5em]">{labText(s)}</SceneLabel>
    </div>
  );
}

function ServiceLab() {
  const [svc, setSvc] = useState<Svc>(SVC_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Start it, crash it, reboot it"
      kind="live"
      onReset={() => {
        setSvc(SVC_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Terminal
          key={session}
          title={`alice@${HOST}: ~`}
          commands={labCommands(svc)}
          state={svc}
          onState={setSvc}
          height={300}
          intro={['# api.service is installed on this server, but not running yet.', '# Start it, crash it, read its logs, then reboot the server.']}
        />
        <ServiceScene s={svc} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const ANALYZE = `$ systemd-analyze
Startup finished in 4.512s (firmware) + 1.203s (loader) + 1.874s (kernel) + 5.116s (userspace) = 12.705s
multi-user.target reached after 5.081s in userspace.

$ systemd-analyze blame | head -4
2.304s postgresql@16-main.service
1.112s systemd-networkd-wait-online.service
 401ms nginx.service
 233ms systemd-journald.service`;

const JOURNAL_FLAGS = `journalctl -u api -f                      # follow new lines as they arrive
journalctl -u api -b -1                   # the previous boot: what happened before it went down?
journalctl -u api -u nginx --since 10:40  # two services, interleaved in time order
journalctl -u api -n 1 -o json-pretty     # every field the journal stored for one line`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ServicesAndSystemd() {
  return (
    <>
      <Lead>
        Reboot a server and, seconds later, its web server, database and app are running again, though nobody has logged
        in; crash the app and it’s back two seconds later. That’s the first process the kernel starts, PID 1, doing its
        job. On most Linux distributions today, that process is <b>systemd</b>.
      </Lead>

      <h2>From power button to PID 1</h2>
      <p>
        Starting a computer is a relay: each stage loads the next one and hands over control. The{' '}
        <Term def="Software stored on a chip on the motherboard that runs first at power-on. It tests the hardware and finds something to boot. UEFI on modern machines, BIOS on old ones.">
          firmware
        </Term>{' '}
        starts a{' '}
        <Term def="A small program on the disk whose job is to load the kernel into memory and start it. GRUB is the most common on Linux.">
          bootloader
        </Term>
        , the bootloader starts the kernel, and the kernel starts the first process. Step through it:
      </p>

      <BootChain />

      <p>
        The{' '}
        <Term def="A small, temporary filesystem loaded into memory next to the kernel. It holds just enough drivers and tools to find and mount the real root disk.">
          initramfs
        </Term>{' '}
        exists because the kernel can’t read a disk it has no driver for, and the driver may live on that very disk. The
        detour through memory solves the chicken-and-egg problem.
      </p>
      <p>
        Once the real disk is mounted, PID 1 is in charge. Everything else, from sshd to your login shell, descends from
        it, which is why it sits at the root of every process tree, as the processes lesson showed. If PID 1 ever exits,
        the kernel panics: there is no machine without it. On machines whose firmware and bootloader report their timings,{' '}
        <code>systemd-analyze</code> shows where the boot time went:
      </p>

      <CodeBlock lang="bash" title="how long did that boot take?" code={ANALYZE} />

      <h2>A service is a short text file</h2>
      <p>
        systemd manages{' '}
        <Term def="Anything systemd manages, described by a small text file: a service, a mount point, a timer, a socket, a target.">
          units
        </Term>
        . The most common kind is a <b>service</b>: a long-running program such as a web server, a database or your API.
        Each is described by a short text file. Here’s a complete one:
      </p>

      <CodeBlock lang="ini" title="/etc/systemd/system/api.service" code={UNIT_FILE} />

      <p>Three sections, three questions:</p>
      <ul>
        <li>
          <code>[Unit]</code>: what is it, and what does it depend on? The <code>Wants=</code>, <code>After=</code> and{' '}
          <code>Requires=</code> lines get their own section next.
        </li>
        <li>
          <code>[Service]</code>: how do you run it? The command, the user to run as, and what to do when it exits.
        </li>
        <li>
          <code>[Install]</code>: when should it start on its own? <code>WantedBy=multi-user.target</code> means that,
          once enabled, it starts with the normal boot. A{' '}
          <Term def="A named group of units that marks a stage of the system, such as multi-user.target: a normal server, ready for logins and network services.">
            target
          </Term>{' '}
          is a stage of the boot that many units can belong to.
        </li>
      </ul>
      <p>
        Notice what’s missing: no <code>&amp;</code>, no <code>nohup</code>, no PID file and no log file. The program just
        runs in the foreground and prints. systemd keeps it running in the background and captures every line it writes.
      </p>
      <p>
        You drive units with <code>systemctl</code>. The two pairs you’ll use most control two different things:
      </p>

      <Table
        head={['Command', 'What it changes']}
        rows={[
          [<code key="s">start / stop</code>, <>Whether it runs <b>now</b></>],
          [<code key="e">enable / disable</code>, <>Whether it starts <b>at boot</b>; <code>enable --now</code> does both</>],
          [<code key="r">restart</code>, 'Stops it and starts a fresh process, with a new PID'],
          [<code key="l">reload</code>, 'Asks the running process to re-read its config, if the unit supports that'],
          [<code key="t">status</code>, 'Nothing: it shows the state, PID, memory and latest log lines'],
        ]}
      />

      <Warning title="Edited a unit file? Tell systemd">
        systemd reads unit files into memory, so after an edit the old version stays in charge until you run{' '}
        <code>sudo systemctl daemon-reload</code> and restart the service; <code>systemctl status</code> warns you when a
        file has changed on disk. And don’t edit the files packages install in <code>/usr/lib/systemd/system</code>: the
        next upgrade overwrites them. <code>sudo systemctl edit nginx</code> saves your changes as a small override file
        under <code>/etc/systemd/system/nginx.service.d/</code> and reloads for you.
      </Warning>

      <h2>Who starts first?</h2>
      <p>A unit can point at another unit in two different ways, and mixing them up is the classic systemd mistake:</p>
      <ul>
        <li>
          <code>Requires=</code> means “<b>start that too</b>”. It pulls the other unit in, but says nothing about order.{' '}
          <code>Wants=</code> is the gentle version: pull it in, but carry on if it fails.
        </li>
        <li>
          <code>After=</code> means “<b>if we’re both starting, wait for it</b>”. It sets an order, but starts nothing.
        </li>
      </ul>
      <p>
        Units with no order between them start in parallel, which is why boots are fast. Here postgresql is stopped and you
        start api. Try all four combinations:
      </p>

      <OrderingLab />

      <p>
        So a real dependency needs both lines. <code>Requires=</code> has one more effect: if you stop or restart
        postgresql, systemd stops or restarts api along with it.
      </p>

      <Deeper title="When is a service “started”? It depends on Type=">
        <p>
          <code>After=</code> waits until the other unit has finished starting. How systemd decides that depends on the
          unit’s <code>Type=</code>:
        </p>
        <ul>
          <li>
            <code>simple</code>, the default: as soon as systemd has forked the process, before your code has run a single
            line.
          </li>
          <li>
            <code>exec</code>: once the program itself has been executed, so a missing binary fails the start.
          </li>
          <li>
            <code>forking</code>: for classic daemons that fork into the background. Started when the original process
            exits.
          </li>
          <li>
            <code>notify</code>: the program says so itself, sending <code>READY=1</code> to systemd (the{' '}
            <code>sd_notify()</code> call) once it really accepts connections.
          </li>
        </ul>
        <p>
          So being <code>After=</code> a <code>Type=simple</code> database can still race, and anything others depend on
          should ideally use <code>notify</code>. Or skip the race with <b>socket activation</b>: a{' '}
          <code>.socket</code> unit has systemd open the listening port itself, so early connections simply wait in the
          queue until the service is up.
        </p>
      </Deeper>

      <h2>Crashes, restarts and the journal</h2>
      <p>When a service’s main process exits, systemd checks <code>Restart=</code>:</p>
      <ul>
        <li>
          <code>no</code>, the default: leave it dead.
        </li>
        <li>
          <code>on-failure</code>: restart it after a non-zero exit code, a crash or a kill signal such as SIGKILL. A clean
          exit is left alone.
        </li>
        <li>
          <code>always</code>: restart it whatever the reason.
        </li>
      </ul>
      <p>
        None of them restarts a service you stopped with <code>systemctl stop</code>: that’s a request, not a failure. And
        if a service dies over and over, systemd gives up after 5 starts within 10 seconds (<code>StartLimitBurst=</code>{' '}
        and <code>StartLimitIntervalSec=</code>) and marks it <b>failed</b>, rather than spinning forever.
      </p>
      <p>
        Whatever a service prints lands in the{' '}
        <Term def="systemd’s log store. It keeps every service’s output together with systemd’s own messages, indexed by unit, PID, priority and boot. You read it with journalctl.">
          journal
        </Term>
        , next to systemd’s own messages about it. Now drive the API yourself: start it, crash it, read its logs, then
        reboot the server.
      </p>

      <ServiceLab />

      <p>
        <code>systemctl status</code> is the summary: running or not, since when, which PID, and the last few log lines.{' '}
        <code>journalctl -u api</code> is the whole story, and a few flags make it sharper:
      </p>

      <CodeBlock lang="bash" title="reading a service’s logs" code={JOURNAL_FLAGS} />

      <Note title="In a container, there’s usually no systemd">
        Inside a container your app normally runs as PID 1 itself, and the container runtime does the supervising: restart
        policies, log collection, stop signals. Same jobs, different supervisor.
      </Note>

      <InProduction title="Units are where production settings live">
        A unit file is also where limits and hardening go: <code>MemoryMax=512M</code> and <code>CPUQuota=50%</code> set
        cgroup limits (more in the namespaces and cgroups lesson), while <code>NoNewPrivileges=yes</code> and{' '}
        <code>ProtectSystem=strict</code> lock the service down. Logs leave the box too: an agent such as Vector, Fluent Bit
        or the OpenTelemetry Collector reads the journal and ships it to central storage. Even Kubernetes nodes run this
        way: kubelet and containerd are ordinary systemd services with <code>Restart=always</code>.
      </InProduction>

      <Quiz
        question="You install a service, run sudo systemctl start api, and it works. After the next reboot it isn’t running, and systemctl status shows inactive (dead). What went wrong?"
        options={[
          'It crashed during boot, and systemd gave up after five tries.',
          'It was started but never enabled, so nothing started it at boot.',
          'Restart= was left at no, so systemd didn’t bring it back after the reboot.',
          'The reboot wiped the unit file from systemd’s memory.',
        ]}
        answer={1}
        explain="start only runs a service now; enable hooks it into a boot target (a symlink in multi-user.target.wants), so systemd starts it at every boot. A crash would show failed, not inactive (dead), and Restart= is about a process dying, not about boots. sudo systemctl enable --now api does both."
      />

      <Takeaways
        items={[
          <>
            Booting is a relay: firmware → bootloader → kernel → <b>PID 1</b>. On most distributions PID 1 is{' '}
            <b>systemd</b>, and every other process descends from it.
          </>,
          <>
            A service is a <b>unit file</b>: <code>ExecStart=</code> is what to run, <code>Requires=</code> what to start
            with it, <code>After=</code> what to wait for, and <code>Restart=</code> what to do when it dies.
          </>,
          <>
            <code>start</code> runs it <b>now</b>, <code>enable</code> runs it <b>at every boot</b>.{' '}
            <code>systemctl status</code> and <code>journalctl -u</code> tell you what it’s doing and what it said.
          </>,
        ]}
      />
    </>
  );
}
