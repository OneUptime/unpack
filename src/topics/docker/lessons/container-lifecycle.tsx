import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CirclePause, CirclePlay, CircleStop, FilePlus2, PackagePlus, Trash2 } from 'lucide-react';
import {
  Arrow,
  Brick,
  CodeBlock,
  Figure,
  Lead,
  Note,
  Quiz,
  SceneLabel,
  Table,
  Takeaways,
  Term,
  Terminal,
  Warning,
  Waterfall,
  type TermCommand,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the lifecycle, driven from a terminal                     */
/* ------------------------------------------------------------------ */

type Status = 'none' | 'created' | 'running' | 'paused' | 'exited' | 'removed';
interface Life {
  status: Status;
  file: boolean;
}

const ID = '3b9f2c7d1a6e';
const notRunning = { out: `Error response from daemon: container ${ID} is not running`, error: true } as const;

const lifeCommands: TermCommand<Life>[] = [
  {
    cmd: 'docker create --name web nginx:alpine',
    when: (s) => s.status === 'none' || s.status === 'removed',
    run: (s) =>
      s.status === 'none' || s.status === 'removed'
        ? { out: `${ID}c41e8f0a9b7d6c5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4`, state: { status: 'created', file: false } }
        : { out: 'docker: Error response from daemon: Conflict. The container name "/web" is already in use.', error: true },
  },
  {
    cmd: 'docker run -d --name web nginx:alpine',
    when: (s) => s.status === 'none' || s.status === 'removed',
    run: (s) =>
      s.status === 'none' || s.status === 'removed'
        ? { out: `${ID}c41e8f0a9b7d6c5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4`, state: { status: 'running', file: false } }
        : { out: 'docker: Error response from daemon: Conflict. The container name "/web" is already in use.', error: true },
  },
  {
    cmd: 'docker start web',
    when: (s) => s.status === 'created' || s.status === 'exited',
    run: (s) => {
      if (s.status === 'none' || s.status === 'removed') return { out: 'Error response from daemon: No such container: web', error: true };
      if (s.status === 'paused') return { out: 'Error response from daemon: cannot start a paused container, try unpause instead', error: true };
      return { out: 'web', state: { ...s, status: 'running' } };
    },
  },
  {
    cmd: 'docker exec web sh -c "echo hello > /notes.txt"',
    match: (i) => i.startsWith('docker exec web sh -c') && i.includes('notes.txt'),
    when: (s) => s.status === 'running' && !s.file,
    run: (s) => (s.status === 'running' ? { out: [], state: { ...s, file: true } } : notRunning),
  },
  {
    cmd: 'docker exec web cat /notes.txt',
    when: (s) => s.status === 'running' && s.file,
    run: (s) =>
      s.status !== 'running'
        ? notRunning
        : s.file
          ? { out: 'hello' }
          : { out: "cat: can't open '/notes.txt': No such file or directory", error: true },
  },
  {
    cmd: 'docker pause web',
    when: (s) => s.status === 'running',
    run: (s) => (s.status === 'running' ? { out: 'web', state: { ...s, status: 'paused' } } : notRunning),
  },
  {
    cmd: 'docker unpause web',
    when: (s) => s.status === 'paused',
    run: (s) =>
      s.status === 'paused'
        ? { out: 'web', state: { ...s, status: 'running' } }
        : { out: `Error response from daemon: container ${ID} is not paused`, error: true },
  },
  {
    cmd: 'docker stop web',
    when: (s) => s.status === 'running',
    run: (s) =>
      s.status === 'running' || s.status === 'exited'
        ? { out: 'web', state: { ...s, status: 'exited' } }
        : s.status === 'paused'
          ? { out: 'web', state: { ...s, status: 'exited' } }
          : { out: 'Error response from daemon: No such container: web', error: true },
  },
  {
    cmd: 'docker ps -a',
    when: (s) => s.status !== 'none',
    run: (s) => {
      const head = 'CONTAINER ID   IMAGE          STATUS                      NAMES';
      const row = (status: string) => `${ID}   nginx:alpine   ${status.padEnd(27)} web`;
      switch (s.status) {
        case 'created':
          return { out: [head, row('Created')] };
        case 'running':
          return { out: [head, row('Up 12 seconds')] };
        case 'paused':
          return { out: [head, row('Up 40 seconds (Paused)')] };
        case 'exited':
          return { out: [head, row('Exited (0) 5 seconds ago')] };
        default:
          return { out: [head] };
      }
    },
  },
  {
    cmd: 'docker rm web',
    when: (s) => s.status === 'exited' || s.status === 'created' || s.status === 'running',
    run: (s) => {
      if (s.status === 'running' || s.status === 'paused')
        return {
          out: 'Error response from daemon: cannot remove container "/web": container is running: stop the container before removing or force remove',
          error: true,
        };
      if (s.status === 'none' || s.status === 'removed') return { out: 'Error response from daemon: No such container: web', error: true };
      return { out: 'web', state: { status: 'removed', file: false } };
    },
  },
];

const STATUS_TEXT: Record<Status, React.ReactNode> = {
  none: (
    <>
      No container yet. <code>docker create</code> makes one without starting it; <code>docker run</code> creates and
      starts it in one go.
    </>
  ),
  created: (
    <>
      <b>Created</b>: the settings and an empty writable layer exist, but no process is running yet.
    </>
  ),
  running: (
    <>
      <b>Running</b>: the main process is alive. It’s PID 1 inside the container.
    </>
  ),
  paused: (
    <>
      <b>Paused</b>: the process is frozen in place. It keeps its memory but gets no CPU time until you unpause it.
    </>
  ),
  exited: (
    <>
      <b>Exited</b>: the process has ended, but the container and its writable layer still exist. Files you wrote are still
      there; <code>docker start</code> brings it back.
    </>
  ),
  removed: (
    <>
      <b>Removed</b>: the container and its writable layer are gone for good, and with them anything that was written
      inside.
    </>
  ),
};

function StateNode({ label, icon: Icon, here }: { label: string; icon: typeof CirclePlay; here: boolean }) {
  return (
    <motion.div
      initial={false}
      animate={{ scale: here ? 1.06 : 1, opacity: here ? 1 : 0.6 }}
      className={[
        'flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[12.5px] font-semibold transition-colors duration-300 sm:px-3 sm:text-[13px]',
        here ? 'border-accent bg-accent text-on-accent shadow-md' : 'border-line-2 bg-surface text-ink',
      ].join(' ')}
    >
      <Icon className="hidden size-4 sm:block" />
      {label}
    </motion.div>
  );
}

function LifecycleScene({ life }: { life: Life }) {
  const s = life.status;
  const alive = s === 'created' || s === 'running' || s === 'paused' || s === 'exited';
  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="grid grid-cols-[auto_minmax(30px,56px)_auto_minmax(30px,56px)_auto] items-center justify-center gap-y-1">
        <StateNode label="Created" icon={PackagePlus} here={s === 'created'} />
        <Arrow dir="right" label="start" active={s === 'running'} />
        <StateNode label="Running" icon={CirclePlay} here={s === 'running'} />
        <Arrow dir="right" both label="pause" active={s === 'paused'} />
        <StateNode label="Paused" icon={CirclePause} here={s === 'paused'} />

        <span />
        <span />
        <div className="flex justify-center">
          <Arrow dir="down" both length={38} label="stop · start" active={s === 'exited'} />
        </div>
        <span />
        <span />

        <StateNode label="Removed" icon={Trash2} here={s === 'removed'} />
        <Arrow dir="left" label="rm" active={s === 'removed'} />
        <StateNode label="Exited" icon={CircleStop} here={s === 'exited'} />
      </div>

      <div className="mx-auto w-full max-w-[320px]">
        <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">container’s writable layer</div>
        {alive ? (
          life.file ? (
            <Brick icon={FilePlus2} label="/notes.txt" meta="“hello”" state="active" size="sm" />
          ) : (
            <Brick label="(no changes yet)" state="ghost" size="sm" />
          )
        ) : (
          <Brick label={s === 'removed' ? 'deleted with the container' : 'doesn’t exist yet'} state="ghost" size="sm" />
        )}
      </div>

      <SceneLabel className="!mt-0 min-h-[3.2em]">{STATUS_TEXT[s]}</SceneLabel>
    </div>
  );
}

function LifecycleLab() {
  const [life, setLife] = useState<Life>({ status: 'none', file: false });
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Drive a container through its life"
      kind="live"
      onReset={() => {
        setLife({ status: 'none', file: false });
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-[1.05fr_1fr]">
        <Terminal
          key={session}
          title="bash"
          commands={lifeCommands}
          state={life}
          onState={setLife}
          height={270}
          intro={['# Create a container, write a file into it, stop it, start it again, then remove it.']}
        />
        <LifecycleScene life={life} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: what docker stop actually does                            */
/* ------------------------------------------------------------------ */

const stopSteps = [
  <>
    <code>docker stop</code> sends <b>SIGTERM</b> to the container’s main process: a polite “please shut down”. Both apps
    receive it at 0 s.
  </>,
  <>
    The well-behaved app stops taking new work, finishes what it’s doing and exits. About a second later it’s gone, with
    exit code <b>0</b>.
  </>,
  <>
    The other app ignores SIGTERM and keeps running. Docker waits, <b>10 seconds</b> by default.
  </>,
  <>
    At 10 s Docker sends <b>SIGKILL</b>. The kernel ends the process on the spot: no cleanup, requests cut off mid-way,
    exit code <b>137</b>.
  </>,
];

function StopTimeline() {
  return (
    <Figure title="What docker stop actually does" steps={stopSteps}>
      {(step) => {
        const ignoreEnd = step === 0 ? 0.25 : step === 1 ? 1.2 : 10;
        return (
          <div className="mx-auto max-w-[760px]">
            <Waterfall
              total={12}
              ticks={6}
              unit=" s"
              labelWidth="34%"
              format={(v) => `${v}s`}
              spans={[
                {
                  key: 'good',
                  label: 'handles SIGTERM',
                  start: 0,
                  end: step === 0 ? 0.25 : 1.2,
                  tone: 'ok',
                  state: step === 1 ? 'active' : 'normal',
                  note: step >= 1 ? 'exits cleanly · code 0' : 'shutting down…',
                },
                {
                  key: 'bad',
                  label: 'ignores SIGTERM',
                  start: 0,
                  end: ignoreEnd,
                  tone: step >= 3 ? 'bad' : 'warn',
                  state: step >= 2 ? 'active' : 'normal',
                  note: step >= 3 ? 'SIGKILL · code 137' : step === 2 ? 'still running… waiting' : 'ignores it',
                },
              ]}
            />
            <div className="mt-4 flex flex-wrap justify-center gap-2 font-mono text-[11px]">
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent-ink">0 s: SIGTERM</span>
              <span className={`rounded-full px-2.5 py-1 ${step >= 3 ? 'bg-bad-soft text-bad' : 'bg-surface-2 text-ink-3'}`}>
                10 s: SIGKILL
              </span>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ContainerLifecycle() {
  return (
    <>
      <Lead>
        A container is born, runs, stops and is eventually removed. Knowing exactly what happens at each step explains most
        “where did my data go?” and “why does it take so long to stop?” moments.
      </Lead>

      <h2>Five states, five commands</h2>
      <p>
        Every container is in one of a handful of states, and each Docker command moves it from one to another. The most
        important thing to notice is the difference between <b>stopping</b> a container and <b>removing</b> it. Try it: write
        a file, stop the container, start it again, then remove it.
      </p>

      <LifecycleLab />

      <p>
        <code>docker run</code> is just <code>create</code> and <code>start</code> in one command. And because a stopped
        container keeps its writable layer, your file survives <code>stop</code> and <code>start</code>. It only disappears
        with <code>rm</code>.
      </p>

      <Warning title="Stopped containers pile up">
        Every <code>docker run</code> without <code>--rm</code> leaves a stopped container behind when it exits, along with its
        writable layer. Use <code>docker run --rm</code> for one-off commands, and <code>docker container prune</code> to
        clean up the rest.
      </Warning>

      <h2>Stopping politely: SIGTERM, then SIGKILL</h2>
      <p>
        Stopping a container means stopping its main process. Docker does it in two stages, using{' '}
        <Term def="Small numbered messages the kernel delivers to a process. SIGTERM (15) asks it to exit; SIGKILL (9) can’t be caught or ignored: the kernel just ends it.">
          signals
        </Term>
        .
      </p>

      <StopTimeline />

      <p>
        If your containers always take about ten seconds to stop, this is why: the app never receives or never handles
        SIGTERM. You’ll see the most common cause, and the fix, in the production-images lesson. To give a slow app more
        time, use <code>docker stop -t 30 web</code>, or <code>stop_grace_period</code> in Compose.
      </p>

      <h2>Reading exit codes</h2>
      <p>
        When a container exits, <code>docker ps -a</code> shows its exit code, like <code>Exited (137)</code>. Codes above 128
        mean “killed by a signal”: subtract 128 to get the signal number.
      </p>

      <Table
        head={['Exit code', 'Meaning', 'Usual cause']}
        rows={[
          ['0', 'Finished successfully', 'The app completed, or shut down cleanly'],
          ['1', 'The app reported an error', 'An unhandled exception, or exit(1)'],
          ['125', 'Docker itself failed', 'A bad flag or a name conflict'],
          ['126 / 127', 'The command couldn’t run', 'Not executable, or not found: check CMD'],
          ['137', 'Killed by SIGKILL (128 + 9)', 'Out of memory, or didn’t stop within the timeout'],
          ['143', 'Ended by SIGTERM (128 + 15)', 'Stopped by docker stop without handling the signal'],
        ]}
      />

      <h2>Bringing containers back automatically</h2>
      <p>
        A <b>restart policy</b> tells Docker what to do when a container’s main process exits. Set it with{' '}
        <code>--restart</code>:
      </p>

      <Table
        head={['Policy', 'Restarts the container when…', 'Good for']}
        rows={[
          [<code key="no">no</code>, 'Never (the default)', 'One-off tasks'],
          [<code key="of">on-failure[:N]</code>, 'It exits with a non-zero code, at most N times', 'Jobs that may fail and should retry'],
          [<code key="al">always</code>, 'It exits for any reason, and when Docker starts up', 'Long-running services'],
          [<code key="us">unless-stopped</code>, 'Like always, unless you stopped it yourself', 'Services you sometimes stop by hand'],
        ]}
      />

      <CodeBlock lang="bash" code={`docker run -d --name web --restart unless-stopped -p 8080:80 nginx:alpine`} />

      <Note title="Restarting doesn’t fix crashes">
        A restart policy hides a crashing app behind a loop of restarts, with a growing delay between attempts. Use it so a
        rare crash heals itself, and check <code>docker logs web</code> to find out why it crashed in the first place.
      </Note>

      <Quiz
        question="docker ps -a shows Exited (137). What most likely happened?"
        options={[
          'The app finished its work normally',
          'It was killed with SIGKILL: it ran out of memory, or ignored SIGTERM during docker stop',
          'The image couldn’t be found',
          'Another container was already using the same port',
        ]}
        answer={1}
        explain="137 is 128 + 9, and signal 9 is SIGKILL. Docker sends it after the stop timeout, and the kernel sends it when a container goes over its memory limit. docker inspect shows which: look for OOMKilled: true."
      />

      <Takeaways
        items={[
          <>Containers move through <b>created → running → (paused) → exited → removed</b>; <code>docker run</code> is create plus start.</>,
          <>A stopped container keeps its writable layer. Only <code>docker rm</code> deletes it, so keep real data in volumes.</>,
          <><code>docker stop</code> sends <b>SIGTERM, waits 10 s, then SIGKILL</b>. Handle SIGTERM, and read exit codes: 137 = killed, 143 = terminated.</>,
        ]}
      />
    </>
  );
}
