import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, HardDrive, MemoryStick, Trash2 } from 'lucide-react';
import {
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  KV,
  Lead,
  Note,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';
import { fmtBytes, fmtCompact } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: the journey of a sample                                   */
/* ------------------------------------------------------------------ */

interface Blk {
  id: string;
  hours: number;
  state?: 'new' | 'gone';
}

const A: Blk = { id: 'a', hours: 18 };
const B: Blk = { id: 'b', hours: 18 };
const C: Blk = { id: 'c', hours: 6 };
const D: Blk = { id: 'd', hours: 2 };
const E: Blk = { id: 'e', hours: 2 };

const DISK: Blk[][] = [
  [A, B, C, D, E],
  [A, B, C, D, E],
  [A, B, C, D, E, { id: 'f', hours: 2, state: 'new' }],
  [A, B, C, { id: 'g', hours: 6, state: 'new' }],
  [{ ...A, state: 'gone' }, B, C, { id: 'g', hours: 6 }],
];

const journeySteps = [
  <>
    New samples land in the <b>head block</b>, in memory. Each series fills a compressed <b>chunk</b> of up to 120
    samples: 30 minutes at one every 15 s.
  </>,
  <>
    Every sample is also appended to the <b>write-ahead log</b> (WAL) on disk. After a crash or restart, Prometheus
    replays it to rebuild the head.
  </>,
  <>
    Every 2 hours, the oldest 2 hours of the head are written to disk as a <b>block</b>: a folder of chunks plus an
    index. Blocks never change.
  </>,
  <>
    In the background, <b>compaction</b> merges blocks: three 2-hour blocks become one 6-hour block, and those merge
    again later. Fewer, bigger blocks make long queries cheaper.
  </>,
  <>
    <b>Retention</b>: once a block is entirely older than 15 days, the default, Prometheus deletes its folder. Old data
    is never edited, only dropped.
  </>,
];

function BlockTile({ b, dim }: { b: Blk; dim: boolean }) {
  const isNew = b.state === 'new';
  const gone = b.state === 'gone';
  return (
    <motion.div
      layout
      layoutId={`tsdb-${b.id}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: gone ? 0.75 : dim ? 0.45 : 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      style={{ flexGrow: b.hours, flexBasis: 0 }}
      className={[
        'flex h-14 min-w-[38px] flex-col items-center justify-center rounded-xl border text-center',
        isNew
          ? 'border-accent-line bg-accent-soft text-accent-ink shadow-[0_0_0_3px_var(--accent-soft)]'
          : gone
            ? 'border-dashed border-line-3 bg-transparent text-ink-4'
            : 'border-line-2 bg-surface text-ink-2',
      ].join(' ')}
    >
      {gone ? <Trash2 className="size-4" /> : <span className="tabular font-mono text-[12px] font-semibold">{b.hours} h</span>}
      <span className="hidden text-[10px] text-ink-4 sm:block">{gone ? 'deleted' : isNew ? 'new' : 'block'}</span>
    </motion.div>
  );
}

function Timeline({ step }: { step: number }) {
  const blocks = DISK[step];
  const headOn = step === 0;
  const walOn = step === 1;
  const blocksDim = step < 2;
  return (
    <div>
      <div className="mb-2 flex items-end gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
        <span className="flex flex-1 items-center gap-1.5">
          <HardDrive className="size-3.5" /> on disk · blocks
        </span>
        <span className="flex w-[88px] shrink-0 items-center gap-1.5 sm:w-[132px]">
          <MemoryStick className="size-3.5" /> in memory
        </span>
      </div>
      <div className="flex items-start gap-1.5">
        <div className="flex min-w-0 flex-1 items-start gap-1.5">
          <div className="flex h-14 w-6 shrink-0 items-center justify-center rounded-xl border border-dashed border-line-2 text-ink-4">
            …
          </div>
          {blocks.map((b) => (
            <BlockTile key={b.id} b={b} dim={blocksDim} />
          ))}
        </div>
        <div className="flex w-[88px] shrink-0 flex-col gap-1.5 sm:w-[132px]">
          <div
            className={[
              'flex h-14 flex-col items-center justify-center rounded-xl border-2 text-center transition-colors duration-300',
              headOn ? 'border-accent bg-accent-soft text-accent-ink' : 'border-accent-line bg-surface text-ink-2',
            ].join(' ')}
          >
            <span className="text-[13px] font-semibold">head</span>
            <span className="text-[10px] text-ink-3">newest 2–3 h</span>
          </div>
          <div
            className={[
              'flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[11.5px] transition-colors duration-300',
              walOn ? 'border-accent-line bg-accent-soft font-semibold text-accent-ink' : 'border-line-2 bg-surface text-ink-3',
            ].join(' ')}
          >
            <HardDrive className="size-3.5" /> WAL
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 font-mono text-[10px] text-ink-4">
        <span>older</span>
        <span className="h-px flex-1 bg-line-2" />
        <ArrowRight className="size-3" />
        <span>now</span>
      </div>
    </div>
  );
}

const CHUNK_ROWS = [
  { name: 'orders_waiting', full: 3, filled: 87 },
  { name: 'http_requests_total{status="200"}', full: 3, filled: 87 },
  { name: 'http_requests_total{status="500"}', full: 0, filled: 23 },
];

const WAL_TEXT = `series  1 = orders_waiting{instance="checkout-1"}
series  2 = http_requests_total{status="200"}
samples 1 @ 12:00:15 = 12     2 @ 12:00:15 = 1027
samples 1 @ 12:00:30 = 14     2 @ 12:00:30 = 1051`;

const BLOCK_TEXT = `chunks/000001   compressed samples
index           label → series → chunks
meta.json       10:00 to 12:00, 4,812 series
tombstones      deletions, if any`;

function Detail({ step }: { step: number }) {
  const title = ['inside the head', 'the write-ahead log', 'a new block is a folder', 'why compact?', 'retention settings'][step];
  return (
    <div className="min-h-[170px]">
      <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">{title}</div>
      <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        {step === 0 && (
          <div className="grid gap-2.5 rounded-2xl border border-line-2 bg-surface p-4">
            {CHUNK_ROWS.map((r) => (
              <div key={r.name} className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:items-center sm:gap-4">
                <span className="truncate font-mono text-[11.5px] text-ink-2">{r.name}</span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: r.full }).map((_, i) => (
                    <span key={i} className="h-3 w-5 rounded-[4px] bg-ink-4/50" title="a full chunk: 120 samples" />
                  ))}
                  <span className="relative h-3 flex-1 overflow-hidden rounded-[4px] border border-accent-line bg-accent-soft">
                    <motion.span
                      className="absolute inset-y-0 left-0 bg-accent"
                      initial={{ width: 0 }}
                      animate={{ width: `${(r.filled / 120) * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                    />
                  </span>
                  <span className="tabular w-[52px] shrink-0 text-right font-mono text-[10.5px] text-ink-3">{r.filled}/120</span>
                </div>
              </div>
            ))}
            <p className="text-[12px] leading-snug text-ink-3">
              Gray: full chunks, closed. Orange: the chunk each series is filling now. The 500s series is newer: the first
              error happened 6 minutes ago.
            </p>
          </div>
        )}
        {step === 1 && <CodeCard title="wal/00000014" code={WAL_TEXT} highlight={[3, 4]} />}
        {step === 2 && <CodeCard title="data/01JF3T6Z4B6K1M9N8P7Q5R4S3T/" code={BLOCK_TEXT} highlight={[1, 2]} />}
        {step === 3 && (
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-2xl border border-line-2 bg-surface p-4">
            <Stat value="84" label="2-hour blocks in a week" />
            <ArrowRight className="size-5 text-ink-4" />
            <Stat value="≈ 10" label="blocks after compaction" tone="accent" />
          </div>
        )}
        {step === 4 && (
          <KV
            rows={[
              ['--storage.tsdb.retention.time', '15d (the default)'],
              ['--storage.tsdb.retention.size', 'off (the default)'],
              ['deleted', '01JD8…/ · 18 h, all older than 15 days'],
            ]}
            highlight={[0]}
          />
        )}
      </motion.div>
    </div>
  );
}

function TsdbJourney() {
  return (
    <Figure title="Where a sample goes" steps={journeySteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[860px] gap-7">
          <Timeline step={step} />
          <Detail step={step} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: disk estimator                                            */
/* ------------------------------------------------------------------ */

const SERIES = [10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000];
const INTERVALS = [
  { value: 10, label: '10 s' },
  { value: 15, label: '15 s' },
  { value: 30, label: '30 s' },
  { value: 60, label: '1 min' },
];
const BYTES_PER_SERIES_RAM = 4096; // rough rule of thumb for the head
const DISKS = [50e9, 100e9, 250e9, 500e9, 1e12, 2e12, 4e12, 8e12];

function DiskEstimator() {
  const [seriesIdx, setSeriesIdx] = useState(3);
  const [scrape, setScrape] = useState(15);
  const [days, setDays] = useState(15);

  const series = SERIES[seriesIdx];
  const perSecond = series / scrape;
  const samples = perSecond * days * 86_400;
  const disk = samples * 1.5;
  const low = samples * 1;
  const high = samples * 2;
  const ram = series * BYTES_PER_SERIES_RAM;
  const need = high * 1.2; // room for the WAL and compaction
  const pick = DISKS.find((d) => d >= need);

  return (
    <Figure
      title="How much disk will Prometheus need?"
      kind="play"
      onReset={() => {
        setSeriesIdx(3);
        setScrape(15);
        setDays(15);
      }}
      controls={
        <Controls>
          <Slider
            label="Active series"
            value={seriesIdx}
            min={0}
            max={SERIES.length - 1}
            onChange={setSeriesIdx}
            format={(i) => fmtCompact(SERIES[i])}
          />
          <Segmented label="Scrape interval" options={INTERVALS} value={scrape} onChange={setScrape} />
          <Slider label="Retention" value={days} min={1} max={90} onChange={setDays} format={(d) => `${d} ${d === 1 ? 'day' : 'days'}`} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-6">
        <div className="overflow-x-auto rounded-2xl border border-line-2 bg-surface px-4 py-3 font-mono text-[12.5px] text-ink-2">
          <span className="whitespace-nowrap">
            {fmtCompact(series)} series ÷ {scrape} s × {days} {days === 1 ? 'day' : 'days'} × 1.5 bytes ≈{' '}
            <b className="text-accent-ink">{fmtBytes(disk)}</b>
          </span>
        </div>

        <div className="grid gap-6 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Stat size="lg" value={fmtBytes(disk)} label={`on disk (${fmtBytes(low)} to ${fmtBytes(high)})`} tone="accent" />
          <Stat value={`${fmtCompact(perSecond)}/s`} label="samples written per second" />
          <Stat value={fmtBytes(ram)} label="memory for the head, roughly" />
        </div>

        <div>
          <div className="mb-2 text-[12.5px] text-ink-3">Smallest disk that fits, with room for the WAL and compaction:</div>
          <div className="flex flex-wrap gap-1.5">
            {DISKS.map((d) => {
              const chosen = d === pick;
              const tooSmall = d < need;
              return (
                <span
                  key={d}
                  className={[
                    'tabular rounded-full border px-2.5 py-1 font-mono text-[11.5px] transition-colors duration-200',
                    chosen
                      ? 'border-transparent bg-accent text-on-accent'
                      : tooSmall
                        ? 'border-line bg-surface text-ink-4 line-through'
                        : 'border-line-2 bg-surface text-ink-3',
                  ].join(' ')}
                >
                  {fmtBytes(d)}
                </span>
              );
            })}
          </div>
        </div>

        <SceneLabel className="!mt-0 min-h-[2.6em] !text-[14px]">
          {pick === undefined ? (
            <>
              <b>Too much for one server.</b> Shorten retention here and keep the history in a long-term store with{' '}
              <code>remote_write</code>.
            </>
          ) : (
            <>
              Drag retention: disk grows with it, but <b>memory doesn’t</b>. Memory follows the number of series.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const REMOTE = `remote_write:
  - url: https://mimir.example.com/api/v1/push
    write_relabel_configs:
      - source_labels: [__name__]
        regex: 'go_.*'            # don't ship Go runtime internals
        action: drop`;

const DATA_DIR = `data/
├── 01JF3T6Z4B6K1M9N8P7Q5R4S3T/   one block, named by a sortable ID
│   ├── chunks/000001          the compressed samples
│   ├── index                  label → series → chunks
│   ├── meta.json              time range, sizes, compaction level
│   └── tombstones             deletions, applied at the next compaction
├── chunks_head/               the head's full chunks, memory-mapped
├── wal/
│   ├── 00000013               WAL segments, up to 128 MB each
│   ├── 00000014
│   └── checkpoint.00000012/   older segments, trimmed to what the head still needs
└── lock`;

export default function Storage() {
  return (
    <>
      <Lead>
        Prometheus keeps everything on its own local disk, in a database built for one job: lots of numbers arriving in time
        order, read back by time range. It never edits old data. It writes new data in big blocks that never change, merges
        them, and deletes whole blocks when they expire. That simple design is why it’s fast and cheap.
      </Lead>

      <h2>Where a sample goes</h2>
      <p>
        A new sample doesn’t go straight into a file. It goes into the <b>head block</b> in memory, and moves to disk in
        batches. Follow it through:
      </p>

      <TsdbJourney />

      <p>
        This design explains a few things you’ll notice in practice. A restart takes a while, because Prometheus replays the
        WAL before it’s ready. Memory use follows the number of series in the head. And deleting old data is cheap, because a
        block is just a folder.
      </p>

      <h2>Why a sample costs only 1–2 bytes</h2>
      <p>
        On paper, a sample is a timestamp and a value, 8 bytes each: 16 bytes. On disk, Prometheus averages one to two. It
        borrows the compression from Facebook’s{' '}
        <Term def="An in-memory time series database Facebook described in 2015. Its compression for timestamps and values is now used by Prometheus and many other systems.">
          Gorilla
        </Term>{' '}
        paper, which works because neighboring samples are boringly similar:
      </p>

      <Table
        head={['', 'Raw', 'Compressed']}
        rows={[
          [
            'Timestamp',
            '8 bytes',
            'Store only how much the gap between samples changed. Scrapes are regular, so it’s usually zero: one bit.',
          ],
          [
            'Value',
            '8 bytes',
            'Store only the bits that differ from the previous value. A value that didn’t change costs one bit.',
          ],
          ['Per sample', '16 bytes', 'About 1–2 bytes on average'],
        ]}
        highlightCol={2}
      />

      <p>
        So samples that arrive on time, with values that barely move, are almost free. A busy counter that changes on every
        scrape costs a little more, but rarely more than a couple of bytes.
      </p>

      <h2>How much disk do I need?</h2>
      <p>
        Because the cost per sample is so predictable, disk is easy to estimate: <b>samples per second × retention × bytes
        per sample</b>. Samples per second is your number of active series divided by the scrape interval. Try your own
        numbers:
      </p>

      <DiskEstimator />

      <p>
        The scrape interval matters as much as the series count, and retention is the cheapest dial of all: it only costs
        disk. To find your real numbers, ask Prometheus itself: <code>prometheus_tsdb_head_series</code> counts active
        series, and <code>rate(prometheus_tsdb_head_samples_appended_total[5m])</code> gives samples per second.
      </p>

      <InProduction title="Limit by time and by size">
        Set retention with <code>--storage.tsdb.retention.time=30d</code>, and add{' '}
        <code>--storage.tsdb.retention.size=200GB</code> as a safety net. Whichever limit is reached first, Prometheus
        deletes the oldest blocks. Give the data directory a fast local SSD, and leave some memory free: Prometheus reads
        blocks through the operating system’s page cache, so spare memory makes queries over older data faster.
      </InProduction>

      <Warning title="Not on NFS">
        Prometheus’s storage needs a local, POSIX-compliant file system. Network file systems such as NFS are not supported
        and have been known to corrupt data. Use a local disk or a block volume.
      </Warning>

      <h2>Keeping data longer than a few weeks</h2>
      <p>
        Local storage is deliberately simple: one server, one disk, no replication. For a year of history, or one view
        across many Prometheus servers, add a long-term store. Prometheus streams every sample to it as it scrapes, with{' '}
        <code>remote_write</code>:
      </p>

      <CodeBlock title="prometheus.yml" lang="yaml" code={REMOTE} highlight={[1, 2]} />

      <p>
        Popular choices are Thanos and Grafana Mimir, which keep blocks in cheap object storage such as S3 and can query
        years of data across many servers, and VictoriaMetrics. You run those yourself, or you send metrics to a hosted
        backend, such as OneUptime. Either way, Prometheus keeps its local copy, so its alerts keep working even when the
        remote store is slow or down.
      </p>

      <Note title="Agent mode">
        If a Prometheus only needs to collect and forward, start it with <code>--agent</code>. It scrapes and sends with{' '}
        <code>remote_write</code>, but keeps no local database for queries or alerts, so it needs far less disk and memory.
      </Note>

      <Deeper title="What’s inside the data directory?">
        <CodeBlock title="ls -R data/ (simplified)" code={DATA_DIR} />
        <p>
          Every block is a self-contained folder covering one time range, and only the head and the WAL change while
          Prometheus runs. That makes blocks easy to ship elsewhere: the Thanos sidecar uploads each new block to object
          storage. For backups, the snapshot API (<code>POST /api/v1/admin/tsdb/snapshot</code>, once the admin API is
          enabled) hard-links the current blocks into a folder you can copy at leisure.
        </p>
      </Deeper>

      <Quiz
        question="Your Prometheus keeps 15 days of data. You raise retention to 60 days and change nothing else. What happens?"
        options={[
          'Disk and memory both grow about 4×',
          'Disk grows about 4×; memory stays about the same',
          'Nothing, until you add more series',
          'Queries over the last hour get 4× slower',
        ]}
        answer={1}
        explain="Disk is samples per second × retention × bytes per sample, so four times the retention needs about four times the disk. Memory is mostly the head block, which holds the last few hours for each active series; that doesn’t change."
      />

      <Takeaways
        items={[
          <>
            New samples go to the <b>head</b> in memory and the <b>WAL</b> on disk. Every 2 hours they become an immutable{' '}
            <b>block</b>; blocks are compacted, and deleted whole after 15 days by default.
          </>,
          <>
            Compression gets a sample down to about <b>1–2 bytes</b>, so disk ≈ series ÷ scrape interval × retention × 1–2
            bytes. Memory follows the number of series.
          </>,
          <>
            For long history or a global view, <code>remote_write</code> to a long-term store. Keep the local disk local: an
            SSD, never NFS.
          </>,
        ]}
      />
    </>
  );
}
