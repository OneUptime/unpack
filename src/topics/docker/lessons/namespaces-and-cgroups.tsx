import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Cog, Cpu, Eye, MemoryStick, Server, SquareTerminal } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Sequence,
  Slider,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: build a container out of a plain process                  */
/* ------------------------------------------------------------------ */

const VIEW_ROWS = [
  { key: 'pid', label: 'Processes', ns: 'PID', host: 'all 214 processes on the server', box: 'only its own: it is PID 1', step: 1 },
  { key: 'mnt', label: 'Files', ns: 'mount', host: 'the host’s disk: /home, /etc, …', box: 'the image’s files: /app, /bin, /etc', step: 2 },
  { key: 'net', label: 'Network', ns: 'network', host: 'eth0 192.168.1.20 and every port', box: 'its own eth0 172.17.0.2, its own ports', step: 3 },
  { key: 'uts', label: 'Hostname', ns: 'UTS', host: 'prod-server-1', box: '7d3f9c2b1e8a', step: 4 },
  { key: 'lim', label: 'Limits', ns: 'cgroup', host: 'none: the whole machine', box: '≤ 512 MB memory, ≤ 1.5 CPUs', step: 5 },
];

const isoSteps = [
  <>
    Start with an ordinary process, <code>node server.js</code>. It can see every process, every file and the host’s
    whole network.
  </>,
  <>
    A <b>PID namespace</b> gives it a private process list. It now sees only itself and its children, and believes it is{' '}
    <b>PID 1</b>.
  </>,
  <>
    A <b>mount namespace</b> gives it its own filesystem tree. Docker mounts the image’s layers as <code>/</code>, so the
    host’s files are out of sight.
  </>,
  <>
    A <b>network namespace</b> gives it its own network interfaces, IP address, ports and <code>localhost</code>.
  </>,
  <>
    A <b>UTS namespace</b> gives it its own hostname. IPC and user namespaces do the same for shared memory and user IDs.
  </>,
  <>
    Finally a <b>cgroup</b> caps what it can <i>use</i>: here at most 512 MB of memory and 1.5 CPUs. That is a container.
  </>,
];

function IsolationFigure() {
  return (
    <Figure title="Turning a process into a container" steps={isoSteps}>
      {(step) => (
        <div className="mx-auto max-w-[760px]">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
            {['PID', 'mount', 'network', 'UTS', 'IPC', 'user', 'cgroup'].map((ns, i) => {
              const on =
                (ns === 'PID' && step >= 1) ||
                (ns === 'mount' && step >= 2) ||
                (ns === 'network' && step >= 3) ||
                ((ns === 'UTS' || ns === 'IPC' || ns === 'user') && step >= 4) ||
                (ns === 'cgroup' && step >= 5);
              return (
                <motion.span key={ns} initial={false} animate={{ opacity: on ? 1 : 0.4 }} transition={{ delay: i * 0.02 }}>
                  <Chip tone={on ? 'accent' : 'neutral'} solid={on}>
                    {ns === 'cgroup' ? 'cgroup limits' : `${ns} ns`}
                  </Chip>
                </motion.span>
              );
            })}
          </div>
          <Group
            label={step === 0 ? 'what node server.js sees: everything' : 'what node server.js sees'}
            icon={Eye}
            active={step > 0}
            dashed={false}
          >
            <div className="grid gap-1.5">
              {VIEW_ROWS.map((r) => {
                const isolated = step >= r.step;
                const current = step === r.step;
                return (
                  <div
                    key={r.key}
                    className={[
                      'grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-2 transition-colors duration-300 sm:grid-cols-[110px_minmax(0,1fr)_auto]',
                      current ? 'border-accent-line bg-accent-soft' : 'border-line bg-surface',
                    ].join(' ')}
                  >
                    <span className="text-[13px] font-semibold text-ink">{r.label}</span>
                    <motion.span
                      key={isolated ? 'box' : 'host'}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`min-w-0 font-mono text-[12px] ${isolated ? 'text-accent-ink' : 'text-ink-3'}`}
                    >
                      {isolated ? r.box : r.host}
                    </motion.span>
                    <span className="hidden font-mono text-[10.5px] text-ink-4 sm:block">{isolated ? r.ns : 'host'}</span>
                  </div>
                );
              })}
            </div>
          </Group>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: limits playground                                         */
/* ------------------------------------------------------------------ */

function LimitsLab() {
  const [memLimit, setMemLimit] = useState(256);
  const [memUse, setMemUse] = useState(180);
  const [cpuLimit, setCpuLimit] = useState(1);
  const cpuWant = 2;
  const oom = memUse > memLimit;
  const runShare = Math.min(1, cpuLimit / cpuWant);
  const slowdown = cpuWant / Math.min(cpuWant, cpuLimit);

  return (
    <Figure
      title="What happens at the limit?"
      kind="play"
      onReset={() => {
        setMemLimit(256);
        setMemUse(180);
        setCpuLimit(1);
      }}
      controls={
        <Controls>
          <Slider label="--memory limit" value={memLimit} min={64} max={1024} step={32} onChange={setMemLimit} format={(v) => `${v} MB`} />
          <Slider label="Memory the app tries to use" value={memUse} min={32} max={1024} step={16} onChange={setMemUse} format={(v) => `${v} MB`} />
          <Slider label="--cpus limit" value={cpuLimit} min={0.25} max={4} step={0.25} onChange={setCpuLimit} format={(v) => v.toFixed(2)} hint="The app has enough work to keep 2 CPUs busy." />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-5 md:grid-cols-2">
        <Group label="memory" icon={MemoryStick} dashed={false} tone={oom ? 'bad' : 'neutral'} active={oom}>
          <Meter
            label="used / limit"
            value={Math.min(memUse, memLimit)}
            max={memLimit}
            format={() => `${Math.min(memUse, memLimit)} / ${memLimit} MB`}
            thresholds={{ warn: memLimit * 0.8, bad: memLimit }}
            height={10}
          />
          <motion.div
            key={oom ? 'oom' : 'ok'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-4 rounded-xl px-3 py-2.5 text-[13.5px] leading-snug ${oom ? 'bg-bad-soft text-ink' : 'bg-ok-soft text-ink'}`}
          >
            {oom ? (
              <>
                <b className="text-bad">OOMKilled · exit 137.</b> The moment it asks for more than {memLimit} MB, the kernel kills
                it. No slowdown, no warning.
              </>
            ) : (
              <>
                <b className="text-ok">Running.</b> {memLimit - memUse} MB of headroom left before the kernel steps in.
              </>
            )}
          </motion.div>
        </Group>

        <Group label="cpu" icon={Cpu} dashed={false} tone={runShare < 1 ? 'warn' : 'neutral'} active={runShare < 1}>
          <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
            <span className="text-ink-3">four 100 ms periods</span>
            <span className="tabular font-mono font-medium text-ink">
              runs {Math.round(runShare * 100)}% of each
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex h-8 overflow-hidden rounded-md border border-line-2 bg-surface-2">
                <motion.div
                  className="h-full bg-accent"
                  initial={false}
                  animate={{ width: `${runShare * 100}%` }}
                  transition={{ type: 'spring', stiffness: 160, damping: 22 }}
                />
                <div className="dash-x h-full flex-1 text-warn/40" />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-4 text-[11.5px] text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-accent" /> running
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-warn/40" /> throttled, waiting
            </span>
          </div>
          <div className={`mt-4 rounded-xl px-3 py-2.5 text-[13.5px] leading-snug text-ink ${runShare < 1 ? 'bg-warn-soft' : 'bg-ok-soft'}`}>
            {runShare < 1 ? (
              <>
                <b className="text-warn">Throttled.</b> It gets {cpuLimit.toFixed(2)} CPUs of time per period, so every task takes{' '}
                <b>{slowdown.toFixed(1)}×</b> longer. Slow, but alive.
              </>
            ) : (
              <>
                <b className="text-ok">Full speed.</b> The limit is above what the app needs.
              </>
            )}
          </div>
        </Group>
      </div>
      <SceneLabel>
        The asymmetry matters: too little <b>CPU</b> makes an app slow; too little <b>memory</b> kills it.
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: what docker run does under the hood                       */
/* ------------------------------------------------------------------ */

const runSteps = [
  <>
    The <code>docker</code> command is just a client. It sends your request to the Docker daemon, <b>dockerd</b>, over a
    local socket.
  </>,
  <>
    dockerd prepares the image and settings, then hands the container to <b>containerd</b>, which manages containers’
    lifecycles.
  </>,
  <>
    containerd starts <b>runc</b>, a small tool that knows how to talk to the kernel, with the image’s files and a config
    file describing the container.
  </>,
  <>
    runc asks the <b>kernel</b> to create the new namespaces and starts a process inside them.
  </>,
  <>runc writes the memory and CPU limits into the process’s <b>cgroup</b>.</>,
  <>
    Finally runc replaces itself with your program, <code>node server.js</code>, and exits. What’s left is a plain Linux
    process with a private view and some limits.
  </>,
];

function UnderTheHood() {
  return (
    <Figure title="What docker run actually does" steps={runSteps}>
      {(step) => (
        <div className="mx-auto max-w-[760px]">
          <Sequence
            step={step}
            actors={[
              { key: 'cli', label: 'docker', sub: 'CLI', icon: SquareTerminal },
              { key: 'dockerd', label: 'dockerd', sub: 'daemon', icon: Server },
              { key: 'containerd', label: 'containerd', icon: Box },
              { key: 'runc', label: 'runc', icon: Cog },
              { key: 'kernel', label: 'kernel', icon: Cpu },
            ]}
            messages={[
              { from: 'cli', to: 'dockerd', label: 'create + start', sub: 'API over a socket' },
              { from: 'dockerd', to: 'containerd', label: 'run container' },
              { from: 'containerd', to: 'runc', label: 'spawn', sub: 'files + config.json' },
              { from: 'runc', to: 'kernel', label: 'new namespaces' },
              { from: 'runc', to: 'kernel', label: 'set cgroup limits' },
              { from: 'runc', to: 'runc', label: 'exec node server.js' },
            ]}
          />
        </div>
      )}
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
        There is no such thing as a “container” inside the Linux kernel. Docker assembles one from two ordinary kernel
        features: <b>namespaces</b>, which limit what a process can see, and <b>cgroups</b>, which limit how much it can use.
      </Lead>

      <h2>Namespaces: what a process can see</h2>
      <p>
        A <Term def="A kernel feature that gives a group of processes their own private copy of one kind of system resource, such as the process list, the network or the hostname.">namespace</Term>{' '}
        wraps one kind of system resource so that processes inside it get their own private copy. There’s one namespace type
        for each kind of resource. Add them one at a time and watch a normal process turn into a container:
      </p>

      <IsolationFigure />

      <p>
        Nothing was copied and nothing was booted. The process still runs directly on the host’s kernel, at full speed. The
        kernel just answers its questions (“which processes exist?”, “what’s in <code>/</code>?”, “what’s my IP?”) from a
        smaller, private world.
      </p>

      <h2>cgroups: how much it can use</h2>
      <p>
        Namespaces don’t stop a process from eating all the memory or CPU on the machine.{' '}
        <Term def="Control groups: a kernel feature that measures and limits the CPU, memory, disk and network use of a group of processes.">cgroups</Term>{' '}
        do. Docker puts every container in its own cgroup and writes your limits into it:
      </p>

      <CodeBlock
        lang="bash"
        code={`$ docker run -d --name api --memory=512m --cpus=1.5 node:20-alpine node server.js
$ docker stats --no-stream api
NAME   CPU %    MEM USAGE / LIMIT    MEM %
api    149.8%   498MiB / 512MiB      97.3%`}
      />

      <p>But the two limits behave very differently when an app hits them. Try both:</p>

      <LimitsLab />

      <p>
        When a container dies with exit code 137, check whether the kernel killed it for using too much memory:{' '}
        <code>docker inspect --format '{'{{.State.OOMKilled}}'}' api</code> prints <code>true</code>. Without a{' '}
        <code>--memory</code> limit, a leaking container keeps growing until the whole machine runs short, and the kernel may
        kill something else instead.
      </p>

      <h2>Who does the work</h2>
      <p>
        So what happens between typing <code>docker run</code> and your app starting? A short chain of programs, each with
        one job:
      </p>

      <UnderTheHood />

      <Deeper title="Build a container by hand, without Docker">
        <p>
          You can try the kernel features yourself on any Linux machine. <code>unshare</code> starts a program in new
          namespaces:
        </p>
        <CodeBlock
          lang="bash"
          code={`$ sudo unshare --pid --fork --mount-proc --uts --net bash
ps aux           # only bash and ps exist; bash is PID 1
hostname demo    # renames this namespace only, not the host
ip addr          # just a loopback interface, and it's down`}
        />
        <p>
          And a container’s limits are plain files. With the systemd cgroup driver, a container’s cgroup lives under{' '}
          <code>/sys/fs/cgroup/system.slice/docker-&lt;id&gt;.scope/</code>:
        </p>
        <CodeBlock
          lang="bash"
          code={`$ cat memory.max
536870912          # 512 MB, in bytes
$ cat cpu.max
150000 100000      # 150 ms of CPU time per 100 ms period = 1.5 CPUs`}
        />
      </Deeper>

      <Warning title="root in a container is root on the host">
        Unless you enable user namespaces (rootless Docker, or <code>userns-remap</code>), user ID 0 inside a container is
        the real root user as far as the kernel is concerned. Namespaces hide things; they don’t change who you are. So run
        apps as a non-root user, never mount <code>/var/run/docker.sock</code> into a container you don’t fully trust, and
        avoid <code>--privileged</code>, which removes most of the walls.
      </Warning>

      <Quiz
        question="Which kernel feature stops a container from using all of the server’s memory?"
        options={['Namespaces', 'cgroups', 'The image’s read-only layers', 'The bridge network']}
        answer={1}
        explain="Namespaces control what a container can see; cgroups control how much it can use. The memory limit is a cgroup setting, and exceeding it gets the process OOM-killed."
      />

      <Takeaways
        items={[
          <>A container is a normal process plus <b>namespaces</b> (what it can see) and <b>cgroups</b> (what it can use).</>,
          <>There’s one namespace per kind of resource: <b>PID, mount, network, UTS, IPC, user</b> and cgroup.</>,
          <>At a cgroup limit, CPU is <b>throttled</b> (slower) but memory is <b>killed</b> (OOMKilled, exit 137).</>,
        ]}
      />
    </>
  );
}
