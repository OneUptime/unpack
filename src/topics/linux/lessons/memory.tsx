import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cells,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Quiz,
  SceneLabel,
  Slider,
  Table,
  Takeaways,
  Term,
  Toggle,
  TONES,
  Warning,
  type Tone,
} from '../../../learn';
import { Eyebrow } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: pages, frames and page tables                             */
/* ------------------------------------------------------------------ */

const vmSteps = [
  <>
    Every process sees its own private memory, numbered from zero. The kernel splits it into 4 KB <b>pages</b>. nginx
    uses pages 0, 1, 2 and 7.
  </>,
  <>
    A <b>page table</b> maps each page to a <b>frame</b> of real RAM. Pages that sit side by side for nginx can be
    anywhere in RAM.
  </>,
  <>
    postgres uses the same page numbers, but its own page table sends them to <b>different frames</b>. Neither process
    can even name the other’s memory.
  </>,
  <>
    Shared code, like the C library, is loaded <b>once</b>. Both page tables point page 7 at the same frame: frame 7.
  </>,
  <>
    nginx asks for 12 KB more memory. The kernel just reserves pages 3, 4 and 5 for it. <b>No RAM is used yet.</b>
  </>,
  <>
    nginx writes to page 3. That’s a <b>page fault</b>: the kernel grabs a free frame, maps it, and nginx carries on,
    never knowing.
  </>,
  <>
    Page 6 was never reserved. Touching it is a <b>segmentation fault</b>: there’s nothing to map, so the kernel kills
    nginx with SIGSEGV.
  </>,
];

type PageState = 'mapped' | 'reserved' | 'unused' | 'fault';

function nginxPages(step: number): PageState[] {
  return Array.from({ length: 8 }, (_, i): PageState => {
    if (i === 6) return step === 6 ? 'fault' : 'unused';
    if (i === 3) return step >= 5 ? 'mapped' : step >= 4 ? 'reserved' : 'unused';
    if (i === 4 || i === 5) return step >= 4 ? 'reserved' : 'unused';
    return 'mapped';
  });
}
const PG_PAGES: PageState[] = ['mapped', 'mapped', 'mapped', 'unused', 'unused', 'unused', 'unused', 'mapped'];

const nginxMap = (step: number): Record<number, number> =>
  step >= 5 ? { 0: 2, 1: 9, 2: 5, 3: 10, 7: 7 } : { 0: 2, 1: 9, 2: 5, 7: 7 };
const PG_MAP: Record<number, number> = { 0: 12, 1: 3, 2: 14, 7: 7 };
const OTHER_FRAMES = [0, 1, 6, 11, 13];

const ACTIVE: { ng: number[]; pg: number[]; frames: number[] }[] = [
  { ng: [0, 1, 2, 7], pg: [], frames: [] },
  { ng: [0, 1, 2], pg: [], frames: [2, 9, 5] },
  { ng: [], pg: [0, 1, 2], frames: [12, 3, 14] },
  { ng: [7], pg: [7], frames: [7] },
  { ng: [3, 4, 5], pg: [], frames: [] },
  { ng: [3], pg: [], frames: [10] },
  { ng: [], pg: [], frames: [] },
];

function pageCells(pages: PageState[], active: number[]) {
  return pages.map((p, i) => {
    const key = String(i);
    if (active.includes(i)) return { key, label: String(i), active: true };
    if (p === 'unused') return { key, empty: true };
    if (p === 'reserved') return { key, label: String(i), empty: true };
    if (p === 'fault') return { key, label: String(i), tone: 'bad' as Tone };
    return { key, label: String(i) };
  });
}

function frameCells(step: number) {
  const used = new Set([...Object.values(nginxMap(step)), ...(step >= 2 ? Object.values(PG_MAP) : []), ...OTHER_FRAMES]);
  return Array.from({ length: 16 }, (_, f) => {
    const key = String(f);
    if (ACTIVE[step].frames.includes(f)) return { key, label: String(f), active: true };
    return used.has(f) ? { key, label: String(f) } : { key, label: String(f), empty: true };
  });
}

function CellRow({ title, children, ghost = false }: { title: React.ReactNode; children: React.ReactNode; ghost?: boolean }) {
  return (
    <motion.div initial={false} animate={{ opacity: ghost ? 0.25 : 1 }} transition={{ duration: 0.3 }}>
      <Eyebrow className="!mb-1.5">{title}</Eyebrow>
      {children}
    </motion.div>
  );
}

function PageTable({
  title,
  map,
  pages,
  hl,
  ghost = false,
}: {
  title: string;
  map: Record<number, number>;
  pages: PageState[];
  hl: number[];
  ghost?: boolean;
}) {
  const rows = pages
    .map((p, i) => ({ i, p }))
    .filter((r) => r.p !== 'unused');
  return (
    <motion.div
      initial={false}
      animate={{ opacity: ghost ? 0.25 : 1 }}
      transition={{ duration: 0.3 }}
      className="min-w-0 rounded-2xl border border-line-2 bg-surface p-3"
    >
      <div className="mb-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-3">{title}</div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 px-1 pb-1 font-mono text-[10.5px] text-ink-4">
        <span>page</span>
        <span>frame</span>
      </div>
      <div className="grid gap-0.5">
        {rows.map(({ i, p }) => {
          const on = hl.includes(i);
          const bad = p === 'fault';
          return (
            <motion.div
              key={i}
              layout="position"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`grid grid-cols-[auto_1fr] gap-x-3 rounded-md px-1 py-[2px] font-mono text-[12px] transition-colors duration-300 ${
                on ? 'bg-accent-soft' : bad ? 'bg-bad-soft' : ''
              }`}
            >
              <span className={`w-[26px] ${on ? 'text-accent-ink' : 'text-ink-2'}`}>{i}</span>
              <span className={bad ? 'text-bad' : p === 'reserved' ? 'text-ink-4' : 'text-ink'}>
                {bad ? '✗ none' : p === 'reserved' ? 'not yet' : `→ ${map[i]}`}
              </span>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

function VirtualMemory() {
  return (
    <Figure title="How each process gets its own memory" steps={vmSteps}>
      {(step) => {
        const a = ACTIVE[step];
        const ng = nginxPages(step);
        return (
          <div className="mx-auto grid max-w-[860px] items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="flex flex-col items-center gap-5">
              <CellRow title="nginx · its pages">
                <Cells items={pageCells(ng, a.ng)} cols={8} />
              </CellRow>
              <CellRow title="RAM · real frames">
                <Cells items={frameCells(step)} cols={8} />
              </CellRow>
              <CellRow title="postgres · its pages" ghost={step < 2}>
                <Cells items={pageCells(PG_PAGES, a.pg)} cols={8} />
              </CellRow>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[11.5px] text-ink-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border border-line-2 bg-surface" /> in use
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border border-dashed border-line-2" /> reserved or free
                </span>
                {step === 6 && (
                  <Chip tone="bad" solid>
                    SIGSEGV
                  </Chip>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <PageTable title="nginx’s page table" map={nginxMap(step)} pages={ng} hl={a.ng} />
              <PageTable title="postgres’s page table" map={PG_MAP} pages={PG_PAGES} hl={a.pg} ghost={step < 2} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: “Linux ate my RAM”                                        */
/* ------------------------------------------------------------------ */

const TOTAL = 15.3; // GiB the kernel can hand out on a “16 GB” server
const KERNEL = 0.5; // the kernel’s own memory, counted as used
const MIN_FREE = 0.4; // kept free for emergencies
const MIN_CACHE = 0.4; // programs’ own code lives in the cache too
const SWAP = 4;

function model(programs: number, files: number, swapOn: boolean) {
  const roomForPrograms = TOTAL - KERNEL - MIN_FREE - MIN_CACHE;
  const inRam = Math.min(programs, roomForPrograms);
  const overflow = programs - inRam;
  const swapUsed = swapOn ? Math.min(overflow, SWAP) : 0;
  const missing = overflow - swapUsed;
  const used = KERNEL + inRam;
  const cache = Math.min(Math.max(files, MIN_CACHE), TOTAL - used - MIN_FREE);
  const free = TOTAL - used - cache;
  const available = Math.max(0, free + cache - 0.3);
  return { used, cache, free, available, swapUsed, missing, oom: missing > 0.001 };
}

/** Like `free -h`: 409Mi, 3.8Gi, 11Gi, 0B. */
function human(gib: number) {
  if (gib < 0.0005) return '0B';
  if (gib < 1) {
    const mib = gib * 1024;
    return mib < 10 ? `${mib.toFixed(1)}Mi` : `${Math.floor(mib)}Mi`;
  }
  if (gib < 10) {
    const s = gib.toFixed(1);
    return s === '10.0' ? '10Gi' : `${s}Gi`;
  }
  return `${Math.floor(gib)}Gi`;
}

function freeOutput(m: ReturnType<typeof model>, swapOn: boolean) {
  const row = (label: string, vals: string[]) => label.padEnd(8) + vals.map((v) => v.padStart(12)).join('');
  const swapTotal = swapOn ? SWAP : 0;
  return [
    row('', ['total', 'used', 'free', 'shared', 'buff/cache', 'available']),
    row('Mem:', [human(TOTAL), human(m.used), human(m.free), human(0.2), human(m.cache), human(m.available)]),
    row('Swap:', [human(swapTotal), human(m.swapUsed), human(swapTotal - m.swapUsed)]),
  ].join('\n');
}

function verdict(m: ReturnType<typeof model>): { tone: Tone; text: React.ReactNode } {
  if (m.oom) {
    return {
      tone: 'bad',
      text: (
        <>
          <b>Out of memory.</b> RAM is full, the cache is down to the bare minimum and there’s no swap left. The OOM killer
          picks a process, usually the biggest, and sends it SIGKILL.
        </>
      ),
    };
  }
  if (m.swapUsed > 0) {
    return {
      tone: 'warn',
      text: (
        <>
          <b>Swapping.</b> Programs need more than the RAM, so the kernel moves their least-used pages to disk. It still
          works, but anything that touches those pages waits for the disk.
        </>
      ),
    };
  }
  if (m.available < 1.5) {
    return {
      tone: 'warn',
      text: (
        <>
          <b>Tight.</b> Almost nothing left to give back: the cache is nearly gone. A bit more and the kernel must swap or
          kill something.
        </>
      ),
    };
  }
  if (m.free < 1 && m.cache > 2) {
    return {
      tone: 'ok',
      text: (
        <>
          <b>Healthy, even though “free” is tiny.</b> The kernel filled idle RAM with file cache and will hand it back the
          moment a program asks. Look at <b>available</b>.
        </>
      ),
    };
  }
  return {
    tone: 'ok',
    text: (
      <>
        <b>Healthy.</b> Lots of RAM is simply free, because the machine hasn’t read many files yet. Over time, cache will
        fill it.
      </>
    ),
  };
}

function MemStat({ label, value, tone, swatch }: { label: string; value: string; tone?: Tone; swatch: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[12px] text-ink-3">
        <span className={`size-2.5 shrink-0 rounded-[3px] ${swatch}`} />
        {label}
      </div>
      <div className={`tabular mt-0.5 font-mono text-[22px] font-semibold leading-tight ${tone ? TONES[tone].text : 'text-ink'}`}>
        {value}
      </div>
    </div>
  );
}

const spring = { type: 'spring' as const, stiffness: 170, damping: 26 };

function MemoryBar({ m }: { m: ReturnType<typeof model> }) {
  const pct = (g: number) => `${(g / TOTAL) * 100}%`;
  return (
    <div>
      <div className="relative mb-1.5 h-7">
        <motion.div
          className="absolute bottom-0 flex flex-col items-end"
          initial={false}
          animate={{ left: pct(m.used), width: pct(m.cache + m.free) }}
          transition={spring}
        >
          <span className="mb-1 whitespace-nowrap font-mono text-[11.5px] font-semibold text-accent-ink">
            available ≈ {human(m.available)}
          </span>
          <span className="h-2 w-full rounded-t-md border-x-2 border-t-2 border-accent" />
        </motion.div>
      </div>
      <div className="flex h-10 w-full overflow-hidden rounded-xl border border-line-2 bg-surface">
        <motion.div className="h-full bg-ink-3" initial={false} animate={{ width: pct(m.used) }} transition={spring} />
        <motion.div
          className="h-full border-l border-info-line bg-info-soft"
          initial={false}
          animate={{ width: pct(m.cache) }}
          transition={spring}
        />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10.5px] text-ink-4">
        <span>0</span>
        <span>RAM: 15.3 GiB</span>
      </div>
    </div>
  );
}

function SwapBar({ m }: { m: ReturnType<typeof model> }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-[42px] shrink-0 font-mono text-[11px] text-ink-3">swap</span>
      <div className="flex h-4 flex-1 overflow-hidden rounded-md border border-line-2 bg-surface" style={{ maxWidth: `${(SWAP / TOTAL) * 100}%` }}>
        <motion.div className="h-full bg-warn" initial={false} animate={{ width: `${(m.swapUsed / SWAP) * 100}%` }} transition={spring} />
      </div>
      <span className="tabular shrink-0 font-mono text-[11px] text-ink-3">
        {human(m.swapUsed)} of {human(SWAP)}
      </span>
    </div>
  );
}

function RamLab() {
  const [programs, setPrograms] = useState(3.5);
  const [files, setFiles] = useState(14);
  const [swapOn, setSwapOn] = useState(true);
  const m = model(programs, files, swapOn);
  const v = verdict(m);
  return (
    <Figure
      title="“Linux ate my RAM!” Did it?"
      kind="play"
      onReset={() => {
        setPrograms(3.5);
        setFiles(14);
        setSwapOn(true);
      }}
      controls={
        <Controls>
          <Slider
            label="Memory programs need"
            value={programs}
            min={0.5}
            max={22}
            step={0.5}
            onChange={setPrograms}
            format={(x) => `${x.toFixed(1)} GiB`}
          />
          <Slider
            label="Files read recently"
            value={files}
            min={0}
            max={40}
            onChange={setFiles}
            format={(x) => `${x} GiB`}
            hint="Logs, database files, binaries: anything read from disk"
          />
          <Toggle label="4 GiB of swap" checked={swapOn} onChange={setSwapOn} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <MemStat label="used" value={human(m.used)} swatch="bg-ink-3" />
          <MemStat label="buff/cache" value={human(m.cache)} swatch="border border-info-line bg-info-soft" />
          <MemStat label="free" value={human(m.free)} swatch="border border-line-2 bg-surface" />
          <MemStat label="available" value={human(m.available)} tone="accent" swatch="bg-accent" />
        </div>
        <MemoryBar m={m} />
        {swapOn && <SwapBar m={m} />}
        {m.oom && (
          <div className="flex justify-center">
            <Chip tone="bad" solid>
              {m.missing.toFixed(1)} GiB doesn’t fit anywhere
            </Chip>
          </div>
        )}
        <CodeCard title="free -h" code={freeOutput(m, swapOn)} highlight={[2]} />
        <SceneLabel className={`!mt-0 !text-[13.5px] ${TONES[v.tone].text}`}>{v.text}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Memory() {
  return (
    <>
      <Lead>
        Every process believes it has a large, private stretch of memory all to itself. It doesn’t: the kernel quietly
        backs small pieces of it with real RAM, and only when they’re used. That one trick explains why{' '}
        <code>free</code> says your RAM is “used”, why that’s fine, and what happens when memory really runs out.
      </Lead>

      <h2>Every process gets its own address space</h2>
      <p>
        A program never sees real RAM. It sees{' '}
        <Term def="The memory addresses a process uses. They are private to the process, and the kernel translates them to real RAM through the page table.">
          virtual memory
        </Term>
        : its own numbered addresses, as if it had the machine to itself. The CPU translates every address on the fly,
        using a{' '}
        <Term def="The kernel’s map, one per process, from each page of the process’s memory to a frame of physical RAM.">
          page table
        </Term>{' '}
        that the kernel keeps for each process. The unit of the map is a <b>page</b>, usually 4 KB.
      </p>

      <VirtualMemory />

      <p>
        This buys three things at once. Processes are <b>isolated</b>: there is no address nginx could use to reach
        postgres’s memory. RAM is <b>shared</b> where it’s safe, so 50 processes using the C library don’t need 50 copies.
        And memory is <b>lazy</b>: reserving memory costs almost nothing, and RAM is only used for pages that are touched.
      </p>
      <p>
        That’s why <code>ps</code> and <code>top</code> show two sizes for every process. <b>VSZ</b> (or VIRT) is all the
        addresses it has reserved. <b>RSS</b> (or RES) is the part actually in RAM right now, which is the number that
        matters.
      </p>

      <CodeBlock
        lang="bash"
        title="reserved vs really in RAM (sizes in KB)"
        code={`$ ps -o pid,vsz,rss,comm -p 1031
    PID    VSZ   RSS COMMAND
   1031 218004 29440 postgres`}
      />

      <h2>Where did all my RAM go?</h2>
      <p>
        Run <code>free -h</code> on a server that has been up for a while, and “free” is often tiny. That’s on purpose.
        Every file the machine reads stays in RAM afterwards, in the{' '}
        <Term def="File data the kernel keeps in otherwise unused RAM, so the next read comes from memory instead of the disk. It is given back as soon as programs need the space.">
          page cache
        </Term>
        , because reading it again from memory is thousands of times faster than from disk. Unused RAM is wasted RAM, so
        the kernel fills it.
      </p>
      <p>
        The cache is never in the way. When a program asks for memory, the kernel drops some cached file data and hands
        over the space. So the column to watch is <b>available</b>, not free. Move the sliders:
      </p>

      <RamLab />

      <Table
        head={['Column', 'What it means']}
        rows={[
          [<b key="u">used</b>, 'Memory that programs and the kernel are really using'],
          [<b key="f">free</b>, 'RAM doing nothing at all. Low is normal on a busy machine'],
          [<b key="b">buff/cache</b>, 'File data kept in RAM for speed. Given back on demand'],
          [<b key="a">available</b>, 'What a new program could get without swapping: free plus most of the cache'],
        ]}
      />

      <Warning title="Don’t “free up” memory by dropping the cache">
        <code>echo 3 &gt; /proc/sys/vm/drop_caches</code> makes <code>free</code> look better and the server slower: every
        file now has to come from disk again. The kernel already drops cache when it needs to. Leave it alone.
      </Warning>

      <h2>When memory really runs out</h2>
      <p>
        If programs together need more than the RAM, the kernel has two moves left. First it uses{' '}
        <Term def="Disk space used as overflow for memory. The kernel moves pages that haven’t been used for a while out of RAM, and reads them back when they are touched.">
          swap
        </Term>
        : it writes pages nobody has touched lately to disk and reuses their frames. A little swap use is normal. But if
        busy pages keep going out and coming back (the <code>si</code> and <code>so</code> columns in{' '}
        <code>vmstat 1</code>), everything slows to the speed of the disk.
      </p>
      <p>
        When even that isn’t enough, the{' '}
        <Term def="The part of the kernel that, when memory is completely exhausted, chooses a process to kill so the rest of the system can continue.">
          OOM killer
        </Term>{' '}
        (out of memory) steps in. It scores every process, mostly by how much memory it uses, and sends the winner SIGKILL.
        The victim gets no warning and no chance to clean up, and its exit status is 137 (128 + 9). The kernel logs every
        kill:
      </p>

      <CodeBlock
        lang="bash"
        title="who did the OOM killer kill?"
        code={`$ sudo dmesg -T | grep -i 'killed process'
[Tue Mar  3 10:41:07 2026] Out of memory: Killed process 4242 (java) total-vm:9183520kB, anon-rss:7862140kB, file-rss:1024kB, shmem-rss:0kB, UID:1000 pgtables:15648kB oom_score_adj:0`}
      />

      <p>
        You can steer the choice. Each process has an <code>oom_score_adj</code> from −1000 to 1000: lower means “kill me
        last”, and −1000 means “never kill me”. systemd sets it with <code>OOMScoreAdjust=</code>.
      </p>

      <InProduction title="Containers run out of memory too, just sooner">
        A container’s memory limit is a cgroup setting (more on that in the containers lesson). When a container hits it,
        the OOM killer runs inside that cgroup only, even if the host has plenty free. In Kubernetes you see{' '}
        <code>OOMKilled</code> and exit code 137. Alert on low <b>available</b> memory and on OOM kills, never on low “free”.
      </InProduction>

      <Deeper title="Overcommit: why malloc almost never fails">
        <p>
          Because pages only use RAM when touched, Linux lets programs reserve more memory than the machine has. This is
          called <b>overcommit</b>. Most programs reserve far more than they ever touch, so it works out, and it’s why{' '}
          <code>malloc</code> in C (or <code>new</code> in C++) almost never fails on Linux.
        </p>
        <p>
          The catch: the bill arrives later. When the pages are finally touched and there’s no RAM or swap left, there’s no
          error to return, because the program is just writing to memory it already has. That’s why Linux needs an OOM
          killer at all. The policy lives in <code>/proc/sys/vm/overcommit_memory</code>: 0 (the default) guesses, 1 always
          says yes, 2 refuses to promise more than swap plus a set share of RAM.
        </p>
        <p>
          A related trap is adding up RSS. Shared pages, like the C library, count in every process that uses them, so the
          total can exceed your RAM. <code>/proc/PID/smaps_rollup</code> has a fairer number, PSS, which splits each shared
          page between the processes that share it.
        </p>
      </Deeper>

      <Quiz
        question="free -h shows: total 15Gi, used 3.8Gi, free 409Mi, buff/cache 11Gi, available 11Gi. Is the server running out of memory?"
        options={[
          'Yes: only 409 MiB is free.',
          'No: 11 GiB is available, because the cache is handed back whenever programs need it.',
          'Yes: 11 GiB of buff/cache means something is leaking memory.',
          'Can’t tell until you drop the caches and look again.',
        ]}
        answer={1}
        explain="Low “free” on a busy server is normal: the kernel keeps file data in otherwise idle RAM. The cache is given back on demand, so “available” (11 GiB here) is what programs could still get."
      />

      <Takeaways
        items={[
          <>
            Each process has its own <b>virtual memory</b>. Page tables map its 4 KB pages to frames of real RAM, lazily,
            the first time each page is touched.
          </>,
          <>
            Idle RAM becomes <b>page cache</b>, and the kernel hands it back on demand. Judge memory by{' '}
            <b>available</b>, not free.
          </>,
          <>
            When programs truly need more than RAM, the kernel <b>swaps</b>, then the <b>OOM killer</b> sends a process
            SIGKILL (exit 137). <code>dmesg</code> records every kill.
          </>,
        ]}
      />
    </>
  );
}
