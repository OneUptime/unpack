import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Cpu, HardDrive, Server } from 'lucide-react';
import {
  Analogy,
  Brick,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Note,
  Quiz,
  SceneLabel,
  Slider,
  Stat,
  Takeaways,
  Term,
  Terminal,
  type TermCommand,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: virtual machines vs containers                            */
/* ------------------------------------------------------------------ */

const APPS = ['App A', 'App B', 'App C'];

const compareSteps = [
  <>
    <b>Virtual machines</b> split one server with a <i>hypervisor</i>, then boot a <b>complete operating system</b>, kernel and all, inside each one.
  </>,
  <>
    <b>Containers</b> skip the extra operating systems. Each app gets its own files and libraries, and they all <b>share the host’s one kernel</b>.
  </>,
  <>
    Fewer copies of an operating system means far less memory, much smaller downloads and much faster starts.
  </>,
];

function Stack({ kind, focus, showStats }: { kind: 'vm' | 'container'; focus: boolean; showStats: boolean }) {
  const vm = kind === 'vm';
  return (
    <Group
      label={vm ? 'Virtual machines' : 'Containers'}
      icon={vm ? Server : Box}
      active={focus}
      dim={!focus && !showStats}
      dashed={false}
      className="w-full"
    >
      <div className="grid grid-cols-3 gap-1.5">
        {APPS.map((app, i) => (
          <div key={app} className="flex flex-col gap-1.5">
            <Brick label={app} size="sm" state={focus ? 'active' : 'normal'} delay={focus ? 0.5 + i * 0.05 : 0} />
            <Brick label="libraries" size="sm" delay={focus ? 0.35 + i * 0.05 : 0} />
            {vm && (
              <Brick label="Guest OS" tone="warn" size="sm" delay={focus ? 0.2 + i * 0.05 : 0} />
            )}
          </div>
        ))}
      </div>
      <div className="mt-1.5 grid gap-1.5">
        {vm ? (
          <Brick label="Hypervisor" size="sm" delay={focus ? 0.1 : 0} />
        ) : (
          <>
            <Brick label="Docker Engine" size="sm" delay={focus ? 0.15 : 0} />
            <Brick icon={Cpu} label="Host OS kernel · shared" size="sm" state="solid" delay={focus ? 0.05 : 0} />
          </>
        )}
        <Brick icon={HardDrive} label="Hardware" size="sm" />
      </div>
      {showStats && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4"
        >
          <Stat size="sm" value={vm ? '30–60 s' : '< 1 s'} label="to start" tone={vm ? 'neutral' : 'accent'} />
          <Stat size="sm" value={vm ? '~1 GB' : '~10 MB'} label="extra memory each" tone={vm ? 'neutral' : 'accent'} />
          <Stat size="sm" value={vm ? 'GBs' : 'MBs'} label="to download" tone={vm ? 'neutral' : 'accent'} />
        </motion.div>
      )}
    </Group>
  );
}

function VmVsContainer() {
  return (
    <Figure title="Two ways to share one server" kind="compare" steps={compareSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[760px] items-start gap-8 sm:grid-cols-2 sm:gap-6">
          <Stack kind="vm" focus={step === 0 || step === 2} showStats={step === 2} />
          <Stack kind="container" focus={step === 1 || step === 2} showStats={step === 2} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: how many apps fit on one server?                          */
/* ------------------------------------------------------------------ */

const HOST_OS_MB = 1024;
const VM_OVERHEAD_MB = 1024;
const CONTAINER_OVERHEAD_MB = 10;

function MemoryBar({
  totalMb,
  count,
  appMb,
  overheadMb,
}: {
  totalMb: number;
  count: number;
  appMb: number;
  overheadMb: number;
}) {
  const unit = appMb + overheadMb;
  const usedPct = ((count * unit) / totalMb) * 100;
  const hostPct = (HOST_OS_MB / totalMb) * 100;
  const u = count > 0 ? 100 / count : 100;
  const a = u * (appMb / unit);
  const gap = Math.min(u * 0.12, 0.35);
  const bg =
    count > 0
      ? `repeating-linear-gradient(90deg, var(--accent) 0 ${a}%, color-mix(in oklab, var(--ink-3) 40%, transparent) ${a}% ${Math.max(a, u - gap)}%, transparent ${Math.max(a, u - gap)}% ${u}%)`
      : 'transparent';
  return (
    <div className="flex h-9 w-full overflow-hidden rounded-xl border border-line-2 bg-surface-2">
      <div className="h-full shrink-0 bg-ink-2" style={{ width: `${hostPct}%` }} title="Host operating system" />
      <motion.div
        className="h-full shrink-0"
        style={{ background: bg }}
        initial={false}
        animate={{ width: `${usedPct}%` }}
        transition={{ type: 'spring', stiffness: 160, damping: 24 }}
      />
    </div>
  );
}

function HowManyFit() {
  const [ramGb, setRamGb] = useState(32);
  const [appMb, setAppMb] = useState(300);
  const totalMb = ramGb * 1024;
  const avail = totalMb - HOST_OS_MB;
  const vms = Math.max(0, Math.floor(avail / (appMb + VM_OVERHEAD_MB)));
  const containers = Math.max(0, Math.floor(avail / (appMb + CONTAINER_OVERHEAD_MB)));
  const share = (n: number) => Math.round(((n * appMb) / totalMb) * 100);
  const ratio = vms > 0 ? (containers / vms).toFixed(1) : '∞';

  const rows = [
    { label: 'Virtual machines', count: vms, overhead: VM_OVERHEAD_MB },
    { label: 'Containers', count: containers, overhead: CONTAINER_OVERHEAD_MB },
  ];

  return (
    <Figure
      title="How many copies of your app fit on one server?"
      kind="play"
      controls={
        <Controls>
          <Slider label="Server memory" value={ramGb} min={8} max={128} step={8} onChange={setRamGb} format={(v) => `${v} GB`} />
          <Slider label="Memory your app needs" value={appMb} min={50} max={2000} step={50} onChange={setAppMb} format={(v) => `${v} MB`} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-7">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-2.5 flex items-end justify-between gap-4">
              <div>
                <div className="text-[13px] font-medium text-ink-3">{r.label}</div>
                <div className="tabular text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink">
                  {r.count} <span className="text-[15px] font-medium tracking-normal text-ink-3">copies</span>
                </div>
              </div>
              <div className="text-right">
                <div className="tabular text-[20px] font-semibold leading-none text-accent-ink">{share(r.count)}%</div>
                <div className="mt-1 text-[12px] text-ink-3">of memory runs your app</div>
              </div>
            </div>
            <MemoryBar totalMb={totalMb} count={r.count} appMb={appMb} overheadMb={r.overhead} />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-accent" /> your app
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-ink-3/40" /> extra operating system per copy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-ink-2" /> host OS
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] border border-line-2 bg-surface-2" /> free
          </span>
        </div>
        <SceneLabel className="!mt-0 !text-[14px]">
          Same server, <b>{ratio}× more copies</b> with containers. Every VM spends about 1 GB on its own operating system before your app even starts.
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: a container is just a process (terminal + live scene)     */
/* ------------------------------------------------------------------ */

type View = 'none' | 'run' | 'ps-in' | 'ps-host' | 'host-in' | 'host-out' | 'kernel-in' | 'kernel-out';
interface ProcState {
  started: boolean;
  view: View;
}

const CONTAINER_ID = '7d3f9c2b1e8a';

const procCommands: TermCommand<ProcState>[] = [
  {
    cmd: 'docker run -d --name web nginx:alpine',
    when: (s) => !s.started,
    run: (s) =>
      s.started
        ? { out: 'docker: Error response from daemon: Conflict. The container name "/web" is already in use.', error: true }
        : { out: `${CONTAINER_ID}4f6d0c5b9a8e7f6d5c4b3a2918f7e6d5c4b3a29187f6e5d4c3b2`, state: { started: true, view: 'run' } },
  },
  {
    cmd: 'docker exec web ps',
    when: (s) => s.started,
    run: (s) =>
      !s.started
        ? { out: 'Error response from daemon: No such container: web', error: true }
        : {
            out: [
              'PID   USER     TIME  COMMAND',
              '    1 root      0:00 nginx: master process nginx -g daemon off;',
              '   30 nginx     0:00 nginx: worker process',
              '   31 nginx     0:00 nginx: worker process',
              '   38 root      0:00 ps',
            ],
            state: { ...s, view: 'ps-in' },
          },
  },
  {
    cmd: 'ps -e | grep nginx',
    when: (s) => s.started,
    run: (s) =>
      !s.started
        ? { out: '' }
        : {
            out: ['  48211 ?        00:00:00 nginx', '  48262 ?        00:00:00 nginx', '  48263 ?        00:00:00 nginx'],
            state: { ...s, view: 'ps-host' },
          },
  },
  {
    cmd: 'docker exec web hostname',
    when: (s) => s.started,
    run: (s) =>
      !s.started
        ? { out: 'Error response from daemon: No such container: web', error: true }
        : { out: CONTAINER_ID, state: { ...s, view: 'host-in' } },
  },
  {
    cmd: 'hostname',
    run: (s) => ({ out: 'prod-server-1', state: { ...s, view: 'host-out' } }),
  },
  {
    cmd: 'docker exec web uname -r',
    when: (s) => s.started,
    run: (s) =>
      !s.started
        ? { out: 'Error response from daemon: No such container: web', error: true }
        : { out: '6.8.0-45-generic', state: { ...s, view: 'kernel-in' } },
  },
  {
    cmd: 'uname -r',
    run: (s) => ({ out: '6.8.0-45-generic', state: { ...s, view: 'kernel-out' } }),
  },
];

const HOST_PROCS = [
  { pid: 1, name: 'systemd' },
  { pid: 642, name: 'sshd' },
  { pid: 1187, name: 'containerd' },
  { pid: 1203, name: 'dockerd' },
  { pid: 2290, name: 'postgres' },
];

const NGINX_PROCS = [
  { pid: 48211, inner: 1, name: 'nginx: master' },
  { pid: 48262, inner: 30, name: 'nginx: worker' },
  { pid: 48263, inner: 31, name: 'nginx: worker' },
];

const VIEW_TEXT: Record<View, React.ReactNode> = {
  none: <>Run the first command to start nginx in a container.</>,
  run: (
    <>
      Docker didn’t boot anything. It asked the kernel to start nginx as a <b>normal process</b> on this server, with blinders on.
    </>
  ),
  'ps-in': (
    <>
      From <b>inside</b>, nginx sees only its own processes, and believes it is <b>PID 1</b>, the first program on the machine.
    </>
  ),
  'ps-host': (
    <>
      From the <b>host</b>, the very same processes are <b>48211, 48262 and 48263</b>, sitting right next to everything else.
    </>
  ),
  'host-in': (
    <>
      Inside, the container has its <b>own hostname</b>: its short ID.
    </>
  ),
  'host-out': (
    <>
      The host keeps its own name. Each container gets a private copy of things like the hostname.
    </>
  ),
  'kernel-in': (
    <>
      The kernel version inside the container is <b>6.8.0-45</b>…
    </>
  ),
  'kernel-out': (
    <>
      …and on the host it is <b>exactly the same</b>. There is only one kernel, and every container shares it.
    </>
  ),
};

function ProcessScene({ state }: { state: ProcState }) {
  const inside = state.view === 'ps-in' || state.view === 'host-in' || state.view === 'kernel-in';
  const kernelFocus = state.view === 'kernel-in' || state.view === 'kernel-out';
  const hostnameFocus = state.view === 'host-in' || state.view === 'host-out';
  return (
    <div className="flex h-full flex-col">
      <Group
        label={
          <>
            Linux server ·{' '}
            <span className={hostnameFocus && !inside ? 'text-accent-ink' : ''}>prod-server-1</span>
          </>
        }
        icon={Server}
        dashed={false}
        className="w-full"
      >
        <div className="grid gap-1">
          {HOST_PROCS.map((p) => (
            <motion.div
              key={p.pid}
              animate={{ opacity: inside ? 0.18 : 1 }}
              className="flex items-center justify-between rounded-lg px-2.5 py-1 font-mono text-[12px] text-ink-2"
            >
              <span>{p.name}</span>
              <span className="tabular text-ink-3">PID {p.pid}</span>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={false}
          animate={{ opacity: state.started ? 1 : 0.35 }}
          className={[
            'relative mt-4 rounded-2xl border-[1.5px] p-3 pt-5 transition-colors duration-300',
            state.started ? 'border-accent bg-accent-soft' : 'border-dashed border-line-3',
          ].join(' ')}
        >
          <span className="absolute -top-[11px] left-3 inline-flex items-center gap-1.5 rounded-full border border-accent-line bg-surface px-2.5 py-[3px] font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-accent-ink">
            <Box className="size-3" />
            container “web”
            {state.started && (
              <span className={hostnameFocus && inside ? 'text-accent' : 'text-ink-3'}>· {CONTAINER_ID}</span>
            )}
          </span>
          {state.started ? (
            <div className="grid gap-1">
              {NGINX_PROCS.map((p) => (
                <div
                  key={p.pid}
                  className="flex items-center justify-between rounded-lg bg-surface px-2.5 py-1 font-mono text-[12px] text-ink shadow-xs"
                >
                  <span>{p.name}</span>
                  <span className="tabular">
                    <motion.span
                      key={inside ? 'in' : 'out'}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={inside ? 'font-semibold text-accent-ink' : 'text-ink-3'}
                    >
                      PID {inside ? p.inner : p.pid}
                    </motion.span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-3 text-center font-mono text-[12px] text-ink-4">not started</div>
          )}
        </motion.div>

        <div className="mt-4">
          <Brick
            icon={Cpu}
            label="Linux kernel 6.8.0-45 · shared"
            state={kernelFocus ? 'active' : 'solid'}
            size="sm"
          />
        </div>
      </Group>
      <SceneLabel className="min-h-[3em]">{VIEW_TEXT[state.view]}</SceneLabel>
    </div>
  );
}

function ContainerIsAProcess() {
  const [state, setState] = useState<ProcState>({ started: false, view: 'none' });
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="See for yourself: a container is a process"
      kind="live"
      onReset={() => {
        setState({ started: false, view: 'none' });
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Terminal
          key={session}
          title="prod-server-1 — bash"
          commands={procCommands}
          state={state}
          onState={setState}
          height={290}
          intro={['# You are logged in to a Linux server with Docker installed.', '# Click a command below, or type it.']}
        />
        <ProcessScene state={state} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function WhatIsAContainer() {
  return (
    <>
      <Lead>
        Forget the whale logo for a minute. A container is not a tiny virtual computer. It is a normal program, running on a
        normal Linux machine, that the kernel has put <b>blinders</b> on, so it can’t see or touch anything else.
      </Lead>

      <h2>Two ways to share one server</h2>
      <p>
        Say you have one big server and three apps. You want them on the same machine, but they must not trip over each
        other: different library versions, different settings, no peeking at each other’s files. There are two classic ways
        to keep them apart.
      </p>

      <VmVsContainer />

      <p>
        The whole difference comes down to one part of the operating system: the{' '}
        <Term def="The core of an operating system. It talks to the hardware and decides which program runs, how much memory it gets and which files it may open.">
          kernel
        </Term>
        . A virtual machine boots its own. A container borrows the host’s.
      </p>

      <Analogy title="Houses vs apartments">
        Virtual machines are separate houses: each one has its own foundation, plumbing and wiring. Containers are
        apartments in one building: private doors and walls, but one shared foundation. The foundation is the kernel.
      </Analogy>

      <h2>Why that matters: how many apps fit?</h2>
      <p>
        Every virtual machine keeps a whole operating system in memory, even when the app inside is tiny. Containers don’t.
        Drag the sliders and watch where the memory goes.
      </p>

      <HowManyFit />

      <h2>A container is just a process</h2>
      <p>
        Here is the part that surprises most people. Starting a container doesn’t boot anything. Docker asks the Linux kernel
        to start your program as an ordinary process, with two kinds of restrictions:
      </p>
      <ul>
        <li>
          <b>It sees less.</b> It gets its own list of processes, its own files, its own network and its own hostname. Linux
          calls these <i>namespaces</i>.
        </li>
        <li>
          <b>It can use less.</b> It can be capped on CPU and memory. Linux calls these <i>cgroups</i>.
        </li>
      </ul>
      <p>That’s it. Start nginx in a container, then look at it from the inside and from the host.</p>

      <ContainerIsAProcess />

      <Note title="On a Mac or Windows?">
        Containers need a Linux kernel, and macOS and Windows don’t have one. So Docker Desktop quietly runs one small Linux
        virtual machine and puts all your containers inside it. Same idea, one extra layer underneath.
      </Note>

      <Deeper title="If the kernel is shared, what is “ubuntu” in docker run ubuntu?">
        <p>
          Only Ubuntu’s <b>files</b>: <code>bash</code>, <code>apt</code>, the C library and the config in <code>/etc</code>.
          There is no kernel in the image. That is why the <code>ubuntu</code> image is under 100 MB while a full Ubuntu
          install is several gigabytes.
        </p>
        <p>
          It also means a container can’t choose its kernel. Run <code>uname -r</code> inside an Ubuntu container on a Fedora
          server and you get Fedora’s kernel version. And a Linux container can’t run natively on a Windows kernel, which is
          why Docker Desktop needs its small Linux VM.
        </p>
      </Deeper>

      <InProduction title="Good walls, not perfect walls">
        Because every container shares one kernel, a serious kernel bug could, in rare cases, let a process break out of its
        container. That is why cloud providers wrap each customer’s containers in their own lightweight VM (AWS Firecracker,
        Kata Containers) or a user-space kernel (gVisor): container convenience with VM-strength walls.
      </InProduction>

      <Quiz
        question="You start five containers on one Linux server. How many kernels are running?"
        options={['Five: one per container', 'One: the host’s kernel, shared by all five', 'Six: the host’s plus one per container', 'None: containers don’t need a kernel']}
        answer={1}
        explain="Containers are processes on the host, so they all run on the host’s single kernel. That is exactly what makes them light — and why a container’s uname -r matches the host’s."
      />

      <Takeaways
        items={[
          <>A container is an <b>ordinary Linux process</b> with blinders (namespaces) and limits (cgroups).</>,
          <>All containers on a machine <b>share the host’s one kernel</b>. Each virtual machine boots its own.</>,
          <>No extra operating system per app means containers are <b>small, start in milliseconds and pack densely</b>, with slightly weaker isolation than VMs.</>,
        ]}
      />
    </>
  );
}
