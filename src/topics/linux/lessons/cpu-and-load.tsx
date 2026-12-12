import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Insight,
  InProduction,
  Lead,
  LineChart,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  TONES,
  type Tone,
} from '../../../learn';
import { Eyebrow } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: time slicing, and what load counts                        */
/* ------------------------------------------------------------------ */

const sliceSteps = [
  <>
    One core, one task (A) that always has work. It gets the core all the time. <b>Load 1</b>: one task wants a CPU.
  </>,
  <>
    Three busy tasks, one core. The scheduler gives each a few milliseconds in turn, so each runs a third of the time.{' '}
    <b>Load 3</b>.
  </>,
  <>
    Same three tasks on <b>4 cores</b>: each gets a core to itself and one core is idle. Still load 3, but now nobody
    waits. Load only means something next to the core count.
  </>,
  <>
    B now waits for the disk, in state <b>D</b>. It uses no CPU at all, yet Linux still counts it. Load 3, with only two
    cores busy.
  </>,
  <>
    And the 500 other processes? They’re <b>asleep</b> (state S), waiting for a request or a timer. Sleepers don’t count,
    so a quiet server has a load near 0.
  </>,
];

interface SliceScene {
  cores: string[];
  disk?: string;
  tasks: { id: string; state: 'R' | 'D' }[];
  load: number;
  focus: string;
}

const A12 = 'AAAAAAAAAAAA';
const SLICE_SCENES: SliceScene[] = [
  { cores: [A12], tasks: [{ id: 'A', state: 'R' }], load: 1, focus: 'A' },
  {
    cores: ['ABCABCABCABC'],
    tasks: [
      { id: 'A', state: 'R' },
      { id: 'B', state: 'R' },
      { id: 'C', state: 'R' },
    ],
    load: 3,
    focus: 'A',
  },
  {
    cores: [A12, 'BBBBBBBBBBBB', 'CCCCCCCCCCCC', '            '],
    tasks: [
      { id: 'A', state: 'R' },
      { id: 'B', state: 'R' },
      { id: 'C', state: 'R' },
    ],
    load: 3,
    focus: '',
  },
  {
    cores: [A12, 'BB          ', 'CCCCCCCCCCCC', '            '],
    disk: '  BBBBBBBBBB',
    tasks: [
      { id: 'A', state: 'R' },
      { id: 'B', state: 'D' },
      { id: 'C', state: 'R' },
    ],
    load: 3,
    focus: 'disk',
  },
  {
    cores: [A12, 'BB          ', 'CCCCCCCCCCCC', '            '],
    disk: '  BBBBBBBBBB',
    tasks: [
      { id: 'A', state: 'R' },
      { id: 'B', state: 'D' },
      { id: 'C', state: 'R' },
    ],
    load: 3,
    focus: 'sleep',
  },
];

function sliceCells(row: string, focus: string, isDisk = false) {
  return row.split('').map((ch, i) => {
    const key = String(i);
    if (ch === ' ') return { key, empty: true };
    if ((isDisk && focus === 'disk') || (!isDisk && ch === focus)) return { key, label: ch, active: true };
    return isDisk ? { key, label: ch, tone: 'info' as Tone } : { key, label: ch };
  });
}

function TimeSlicing() {
  return (
    <Figure title="Many tasks, few cores" steps={sliceSteps}>
      {(step) => {
        const s = SLICE_SCENES[step];
        const n = s.cores.length;
        return (
          <div className="mx-auto grid max-w-[860px] items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="flex flex-col items-center gap-3">
              <AnimatePresence initial={false}>
                {s.cores.map((row, i) => (
                  <motion.div
                    key={`core-${i}`}
                    layout="position"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Eyebrow className="!mb-1">core {i}</Eyebrow>
                    <Cells items={sliceCells(row, s.focus)} cols={12} size={20} />
                  </motion.div>
                ))}
                {s.disk && (
                  <motion.div
                    key="disk"
                    layout="position"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-2"
                  >
                    <Eyebrow className="!mb-1">waiting for the disk</Eyebrow>
                    <Cells items={sliceCells(s.disk, s.focus, true)} cols={12} size={20} />
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="font-mono text-[11px] text-ink-4">time → (each square: a few milliseconds)</div>
            </div>

            <div className="flex flex-col items-center gap-5 lg:items-start">
              <div className="flex gap-8">
                <Stat value={String(s.load)} label="load" tone="accent" />
                <Stat value={String(n)} label={n === 1 ? 'core' : 'cores'} />
                <Stat value={(s.load / n).toFixed(2)} label="load per core" />
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 lg:justify-start">
                {s.tasks.map((t) => (
                  <Chip key={t.id} tone={t.state === 'D' ? 'info' : 'neutral'}>
                    {t.id} · {t.state === 'R' ? 'R, wants a CPU' : 'D, waiting for disk'}
                  </Chip>
                ))}
                {step === 4 && (
                  <Chip tone="accent" solid>
                    500 × S, asleep: not counted
                  </Chip>
                )}
              </div>
              <div className="rounded-xl bg-surface-2/70 px-3 py-2 font-mono text-[12px] text-ink-2">
                load = tasks in R + tasks in D
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: is this server overloaded?                                */
/* ------------------------------------------------------------------ */

function loadVerdict(cores: number, wantCpu: number, disk: number): { tone: Tone; text: React.ReactNode } {
  const load = wantCpu + disk;
  const running = Math.min(wantCpu, cores);
  const queued = wantCpu - running;
  const busy = running / cores;
  const per = load / cores;
  if (load === 0) return { tone: 'ok', text: <>Nothing wants the CPU. Load 0: every task is asleep.</> };
  if (disk > 0 && busy <= 0.5 && per > 1) {
    return {
      tone: 'warn',
      text: (
        <>
          <b>High load, quiet CPU.</b> Most of the load is tasks stuck waiting for the disk. Adding CPUs won’t help: look at
          the disk (or a network file system).
        </>
      ),
    };
  }
  if (queued > 0) {
    return {
      tone: per >= 2 ? 'bad' : 'warn',
      text: (
        <>
          <b>{per >= 2 ? 'Badly overloaded.' : 'Overloaded.'}</b> At any moment {queued} {queued === 1 ? 'task waits' : 'tasks wait'}{' '}
          for a core, so everything takes longer than it should.
        </>
      ),
    };
  }
  if (busy >= 0.7) {
    return { tone: 'ok', text: <><b>Busy but fine.</b> Every task that wants a core gets one.</> };
  }
  return {
    tone: 'ok',
    text: (
      <>
        <b>Plenty of room.</b> {cores - running} of {cores} {cores === 1 ? 'core is' : 'cores are'} idle.
      </>
    ),
  };
}

function LoadLab() {
  const [cores, setCores] = useState(4);
  const [wantCpu, setWantCpu] = useState(6);
  const [disk, setDisk] = useState(0);
  const load = wantCpu + disk;
  const running = Math.min(wantCpu, cores);
  const queued = wantCpu - running;
  const v = loadVerdict(cores, wantCpu, disk);

  const coreCells = Array.from({ length: cores }, (_, i) =>
    i < running ? { key: String(i), label: 'R' } : { key: String(i), empty: true },
  );
  const queueCells = Array.from({ length: queued }, (_, i) => ({ key: String(i), label: 'R', tone: 'warn' as Tone }));
  const diskCells = Array.from({ length: disk }, (_, i) => ({ key: String(i), label: 'D', tone: 'info' as Tone }));

  return (
    <Figure
      title="Is this server overloaded?"
      kind="play"
      onReset={() => {
        setCores(4);
        setWantCpu(6);
        setDisk(0);
      }}
      controls={
        <Controls>
          <Slider label="CPU cores" value={cores} min={1} max={16} onChange={setCores} />
          <Slider label="Tasks that want CPU (R)" value={wantCpu} min={0} max={24} onChange={setWantCpu} />
          <Slider label="Tasks waiting for disk (D)" value={disk} min={0} max={16} onChange={setDisk} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] items-start gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div>
            <Eyebrow>
              cores · {running} busy, {cores - running} idle
            </Eyebrow>
            <Cells items={coreCells} cols={8} size={26} />
          </div>
          <div>
            <Eyebrow>waiting for a core · {queued}</Eyebrow>
            {queued > 0 ? <Cells items={queueCells} cols={8} size={26} /> : <div className="h-[26px] text-[12px] text-ink-4">none</div>}
          </div>
          <div>
            <Eyebrow>waiting for the disk · {disk}</Eyebrow>
            {disk > 0 ? <Cells items={diskCells} cols={8} size={26} /> : <div className="h-[26px] text-[12px] text-ink-4">none</div>}
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-4">
            <Stat value={String(load)} label="load" tone="accent" />
            <Stat value={(load / cores).toFixed(2)} label="per core" />
            <Stat value={`${Math.round((running / cores) * 100)}%`} label="CPU busy" />
          </div>
          <div className="rounded-xl bg-surface-2/70 px-3 py-2 font-mono text-[12px] leading-relaxed text-ink-2">
            load = {wantCpu} (R) + {disk} (D) = {load}
          </div>
          <SceneLabel className={`!mt-0 !text-left !text-[13.5px] ${TONES[v.tone].text}`}>{v.text}</SceneLabel>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the three averages                                        */
/* ------------------------------------------------------------------ */

const MINUTES = 30;
const SPIKE_AT = 5;
const BASE = 1;
const SPIKE = 8;
const TICK = 5; // seconds: the kernel updates the averages every 5 s

function simulate(spikeMinutes: number) {
  const e1 = Math.exp(-TICK / 60);
  const e5 = Math.exp(-TICK / 300);
  const e15 = Math.exp(-TICK / 900);
  let l1 = BASE;
  let l5 = BASE;
  let l15 = BASE;
  const out = { actual: [] as number[], m1: [] as number[], m5: [] as number[], m15: [] as number[] };
  const ticks = (MINUTES * 60) / TICK;
  for (let i = 0; i <= ticks; i++) {
    const t = (i * TICK) / 60;
    const n = t > SPIKE_AT && t <= SPIKE_AT + spikeMinutes ? SPIKE : BASE;
    if (i > 0) {
      l1 = l1 * e1 + n * (1 - e1);
      l5 = l5 * e5 + n * (1 - e5);
      l15 = l15 * e15 + n * (1 - e15);
    }
    out.actual.push(n);
    out.m1.push(l1);
    out.m5.push(l5);
    out.m15.push(l15);
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** What uptime prints at `minutes` into the chart (which starts at 10:00:00, 3 h 2 min after a reboot 12 days ago). */
function uptimeLine(minutes: number, m1: number, m5: number, m15: number) {
  const secs = 10 * 3600 + Math.round(minutes * 60);
  const now = `${pad(Math.floor(secs / 3600))}:${pad(Math.floor((secs % 3600) / 60))}:${pad(secs % 60)}`;
  const up = 3 * 60 + 2 + Math.floor(minutes);
  const upText = `${String(Math.floor(up / 60)).padStart(2)}:${pad(up % 60)}`;
  return ` ${now} up 12 days, ${upText},  1 user,  load average: ${m1.toFixed(2)}, ${m5.toFixed(2)}, ${m15.toFixed(2)}`;
}

function trend(m1: number, m15: number) {
  if (m1 > m15 * 1.25 && m1 - m15 > 0.3) {
    return 'The 1-minute number is well above the 15-minute one: the load went up in the last few minutes.';
  }
  if (m1 < m15 * 0.8 && m15 - m1 > 0.3) {
    return 'The 1-minute number is below the 15-minute one: the load was higher earlier and is calming down.';
  }
  return 'All three roughly agree: the load has been steady for a while.';
}

function ThreeAverages() {
  const [spike, setSpike] = useState(5);
  const [at, setAt] = useState(10);
  const sim = simulate(spike);
  const every = 6; // one chart point per 30 s
  const pick = (a: number[]) => a.filter((_, i) => i % every === 0);
  const idx = Math.round((at * 60) / TICK);
  const now = { m1: sim.m1[idx], m5: sim.m5[idx], m15: sim.m15[idx] };
  const uptime = uptimeLine(at, now.m1, now.m5, now.m15);

  return (
    <Figure
      title="Why load average has three numbers"
      kind="sim"
      onReset={() => {
        setSpike(5);
        setAt(10);
      }}
      controls={
        <Controls>
          <Segmented
            label="A burst of 8 busy tasks lasting"
            options={[
              { value: 1, label: '1 min' },
              { value: 5, label: '5 min' },
              { value: 20, label: '20 min' },
            ]}
            value={spike}
            onChange={setSpike}
          />
          <Slider
            label="Run uptime at"
            value={at}
            min={0}
            max={MINUTES}
            step={0.5}
            onChange={setAt}
            format={(v) => `minute ${v}`}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-5">
        <LineChart
          height={230}
          yMin={0}
          yMax={9}
          yTicks={[0, 4, 8]}
          series={[
            { key: 'actual', points: pick(sim.actual), tone: 'muted', label: 'tasks wanting CPU', dashed: true, step: true },
            { key: 'm15', points: pick(sim.m15), tone: 'neutral', label: '15-min average' },
            { key: 'm5', points: pick(sim.m5), tone: 'info', label: '5-min average' },
            { key: 'm1', points: pick(sim.m1), tone: 'accent', label: '1-min average' },
          ]}
          threshold={{ value: 4, label: '4 cores', tone: 'warn' }}
          band={{ from: SPIKE_AT / MINUTES, to: Math.min(1, (SPIKE_AT + spike) / MINUTES), tone: 'warn' }}
          markers={[{ at: at / MINUTES, tone: 'accent' }]}
          xLabels={['0', '5', '10', '15', '20', '25', '30 min']}
        />
        <div className="overflow-x-auto rounded-xl border border-line-2 bg-surface px-3.5 py-2.5 font-mono text-[12px] text-ink-2">
          <div className="whitespace-pre text-ink-3">$ uptime</div>
          <div className="whitespace-pre">{uptime}</div>
        </div>
        <SceneLabel className="!mt-0 !text-[13.5px]">{trend(now.m1, now.m15)}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function CpuAndLoad() {
  return (
    <>
      <Lead>
        A CPU core runs one thing at a time. Linux makes hundreds of programs feel simultaneous by switching between them
        many times a second. <b>Load average</b> is simply a count of the tasks that want a core (plus, on Linux, those
        stuck waiting for the disk), smoothed over 1, 5 and 15 minutes.
      </Lead>

      <h2>Sharing a few cores between many tasks</h2>
      <p>
        The kernel’s{' '}
        <Term def="The part of the kernel that decides which task runs on which CPU core, and for how long.">
          scheduler
        </Term>{' '}
        keeps a queue of tasks that are ready to run. Every few milliseconds it pauses the task on a core, saves its
        registers, and puts the next one on: a <b>context switch</b>. A task that’s waiting for something, like a network
        packet or a timer, isn’t in the queue at all, so it costs nothing.
      </p>
      <p>
        <b>Load</b> is the length of that line, including whoever is on a core right now. Here is what it counts, and what
        it doesn’t:
      </p>

      <TimeSlicing />

      <p>
        Most systems count only tasks that want a CPU. Linux also counts tasks in{' '}
        <Term def="State D: a task waiting for I/O, usually the disk, that can’t be interrupted until the I/O completes.">
          uninterruptible sleep
        </Term>{' '}
        (state D), which usually means waiting for a disk or a network file system. So on Linux, load measures “demand for
        the machine”, not just “demand for CPU”. That surprises a lot of people.
      </p>
      <p>
        To see what the cores are actually doing, look at the <code>%Cpu(s)</code> line in <code>top</code>. It splits all
        CPU time into buckets:
      </p>

      <CodeBlock
        lang="text"
        title="top, first three lines"
        code={`top - 14:26:51 up 12 days,  7:29,  1 user,  load average: 6.83, 4.07, 2.01
Tasks: 412 total,   9 running, 403 sleeping,   0 stopped,   0 zombie
%Cpu(s): 92.1 us,  6.3 sy,  0.0 ni,  1.6 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st`}
        highlight={[3]}
      />

      <Table
        head={['Field', 'Time spent…']}
        rows={[
          [<code key="us">us</code>, 'running your programs’ own code'],
          [<code key="sy">sy</code>, 'in the kernel, on their behalf (system calls)'],
          [<code key="ni">ni</code>, 'running low-priority (“niced”) programs'],
          [<code key="id">id</code>, 'idle, with nothing to do'],
          [<code key="wa">wa</code>, 'idle, while some task waits for disk I/O'],
          [<code key="st">st</code>, 'stolen: on a virtual machine, the host gave the core to another VM'],
        ]}
      />

      <p>
        You can tip the balance between tasks. <code>nice -n 10 ./backup.sh</code> starts a job at a lower priority: when
        the cores are contested, the scheduler gives it a smaller share, but it still uses idle CPU freely.
      </p>

      <h2>Is a load of 6 bad?</h2>
      <p>
        It depends entirely on the number of cores. On a 32-core server, 6 is relaxed. On 4 cores, 6 means two tasks are
        always waiting. Divide the load by the core count (<code>nproc</code> prints it): around 1 per core means fully
        busy, above 1 means tasks are queueing.
      </p>

      <LoadLab />

      <Insight title="High load does not always mean busy CPUs">
        If the load is high but <code>top</code> shows the CPUs mostly idle, check <code>wa</code> (I/O wait) and look
        for processes in state D. The CPUs are fine; something is waiting on a slow or overloaded disk, or a hung network
        file system.
      </Insight>

      <h2>Why three numbers?</h2>
      <p>
        The kernel recounts every 5 seconds, but a raw count jumps around too much to be useful. So it keeps three
        running averages that forget the past at different speeds: over about 1, 5 and 15 minutes. Together they tell you
        the <b>direction</b>: if the 1-minute number is far above the 15-minute one, load is climbing right now.
      </p>

      <ThreeAverages />

      <p>
        Notice that a one-minute burst barely moves the 15-minute average, and that all three lag behind reality: even the
        1-minute average needs a few minutes to fully catch up. For “what is happening this second”, use{' '}
        <code>vmstat 1</code>, where <code>r</code> is tasks running or waiting for a CPU and <code>b</code> is tasks
        blocked on I/O:
      </p>

      <CodeBlock
        lang="bash"
        title="the same story, three ways"
        code={`$ uptime
 14:26:51 up 12 days,  7:29,  1 user,  load average: 6.83, 4.07, 2.01
$ cat /proc/loadavg              # 1, 5, 15 min, running/total tasks, last PID
6.83 4.07 2.01 9/412 28911
$ vmstat 1 3
procs -----------memory---------- ---swap-- -----io---- -system-- -------cpu-------
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st gu
 9  0      0 418252  94112 11402560    0    0     2    41  812 1450  3  1 96  0  0  0
 8  0      0 418004  94112 11402588    0    0     0    12 4108 6210 96  4  0  0  0  0
 9  0      0 417880  94112 11402600    0    0     0     8 4095 6198 95  5  0  0  0  0`}
      />

      <InProduction title="Alert on load per core, and keep it in context">
        A sensible alert is “load per core above 1.5 for 15 minutes” rather than any fixed number. Pair it with CPU usage
        and I/O wait, so you can tell CPU pressure from disk trouble at a glance. Short spikes are normal; that’s what the
        15-minute average is for.
      </InProduction>

      <Deeper title="How the averages are computed, and a better signal: PSI">
        <p>
          Every 5 seconds the kernel counts tasks in state R or D and updates each average as{' '}
          <code>load = load × e + count × (1 − e)</code>, with <code>e</code> = e<sup>−5/60</sup>, e<sup>−5/300</sup> or e
          <sup>−5/900</sup>. That’s an exponentially weighted moving average: recent counts weigh most, old ones fade away
          but never quite vanish. This lesson’s chart uses exactly this formula.
        </p>
        <p>
          Since kernel 4.20, Linux also offers <b>pressure stall information</b> (PSI): <code>/proc/pressure/cpu</code>,{' '}
          <code>/proc/pressure/memory</code> and <code>/proc/pressure/io</code>. Instead of counting tasks, it reports the
          share of time that tasks were stalled waiting for each resource, such as <code>some avg10=12.50</code> (12.5% of
          the last 10 seconds). It separates CPU, memory and disk trouble, which load average mixes together.
        </p>
      </Deeper>

      <Quiz
        question="A 4-core server shows load average 8.0, but top says the CPUs are 85% idle and wa (I/O wait) is high. What’s most likely going on?"
        options={[
          'The CPUs are overloaded: 8 tasks on 4 cores.',
          'Many tasks are stuck waiting for the disk (state D), which Linux counts in the load.',
          'top is wrong; load average is the more accurate number.',
          'The load average is stale and will drop within a few seconds.',
        ]}
        answer={1}
        explain="Linux counts tasks in uninterruptible sleep (usually waiting for disk I/O) in the load, even though they use no CPU. High load with idle CPUs and high I/O wait points at the storage, not the processors."
      />

      <Takeaways
        items={[
          <>
            The scheduler shares cores by giving each runnable task a few milliseconds in turn. Sleeping tasks cost
            nothing.
          </>,
          <>
            <b>Load</b> counts tasks that want a CPU plus tasks waiting for disk (state D). Always divide it by the number
            of cores.
          </>,
          <>
            The three numbers are 1, 5 and 15-minute moving averages. Compare them to see whether load is rising or
            falling.
          </>,
        ]}
      />
    </>
  );
}
