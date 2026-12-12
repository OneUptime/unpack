import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, FileText, Folder, HardDrive, Link2, Monitor, Trash2, User, X, type LucideIcon } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Table,
  Takeaways,
  Term,
  TONES,
  Warning,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function Panel({
  title,
  icon: Icon,
  focus = false,
  ghost = false,
  badge,
  children,
  className = '',
}: {
  title: React.ReactNode;
  icon: LucideIcon;
  focus?: boolean;
  ghost?: boolean;
  badge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: ghost ? 0.4 : 1 }}
      transition={{ duration: 0.3 }}
      className={[
        'min-w-0 rounded-2xl border-[1.5px] bg-surface p-3 transition-[border-color,box-shadow] duration-300',
        focus ? `${TONES.accent.border} ${TONES.accent.ring}` : ghost ? 'border-dashed border-line-2' : 'border-line-2',
        className,
      ].join(' ')}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={`inline-flex min-w-0 items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] ${focus ? 'text-accent-ink' : 'text-ink-3'}`}
        >
          <Icon className="size-3.5 shrink-0" />
          <span className="truncate">{title}</span>
        </span>
        {badge}
      </div>
      {children}
    </motion.div>
  );
}

function Field({ k, v, hl = false }: { k: string; v: React.ReactNode; hl?: boolean }) {
  return (
    <div
      className={`grid grid-cols-[56px_minmax(0,1fr)] items-baseline gap-2 rounded-md px-1.5 py-[3px] transition-colors duration-300 ${hl ? 'bg-accent-soft' : ''}`}
    >
      <span className={`font-mono text-[11px] ${hl ? 'text-accent-ink' : 'text-ink-4'}`}>{k}</span>
      <span className="min-w-0 truncate font-mono text-[12px] text-ink">{v}</span>
    </div>
  );
}

/** A down arrow on small screens, a right arrow on large ones. */
function Flow({ label, on }: { label?: string; on: boolean }) {
  return (
    <>
      <div className="flex justify-center lg:hidden">
        <Arrow dir="down" label={label} active={on} flow={on} length={34} />
      </div>
      <div className="hidden h-full items-center lg:flex">
        <Arrow dir="right" label={label} active={on} flow={on} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: name → inode → data                                       */
/* ------------------------------------------------------------------ */

const inodeSteps = [
  <>
    A <b>directory</b> is a list of names, each with a number. The name notes.txt points to <b>inode</b> 524301.
  </>,
  <>
    The inode is the file itself: owner, permissions, size and where the data is. Notice what it doesn’t hold: the
    name.
  </>,
  <>
    The bytes live in <b>data blocks</b> on the disk. To read the file, the kernel goes name → inode → blocks.
  </>,
  <>
    <code>ln</code> makes a <b>hard link</b>: a second name for the same inode. Both names are equal. The inode’s link
    count is now 2.
  </>,
  <>
    <code>ln -s</code> makes a <b>symbolic link</b>: a new, tiny file whose content is a path. Opening latest makes the
    kernel look up notes.txt instead.
  </>,
  <>
    <code>rm</code> only removes a <b>name</b>. The link count drops to 1 and todo.txt still works, but latest now
    points at a name that’s gone.
  </>,
  <>
    With no names left, and no process holding it open, the kernel frees the <b>inode and its blocks</b>. Now the data is
    really gone.
  </>,
];

const STEP_CMD: { cmd: string; out?: string }[] = [
  { cmd: 'ls -i notes.txt', out: '524301 notes.txt' },
  { cmd: 'stat notes.txt' },
  { cmd: 'cat notes.txt', out: 'buy milk' },
  { cmd: 'ln notes.txt todo.txt' },
  { cmd: 'ln -s notes.txt latest' },
  { cmd: 'rm notes.txt' },
  { cmd: 'rm todo.txt' },
];

type EntryState = 'normal' | 'new' | 'removed' | 'broken';
interface Entry {
  name: string;
  ino: number;
  state: EntryState;
}

function entries(step: number): Entry[] {
  const list: Entry[] = [];
  if (step <= 5) list.push({ name: 'notes.txt', ino: 524301, state: step === 5 ? 'removed' : 'normal' });
  if (step >= 3) list.push({ name: 'todo.txt', ino: 524301, state: step === 3 ? 'new' : step === 6 ? 'removed' : 'normal' });
  if (step >= 4) list.push({ name: 'latest', ino: 524877, state: step === 4 ? 'new' : 'broken' });
  return list;
}

function CommandBar({ step }: { step: number }) {
  const c = STEP_CMD[step];
  return (
    <div className="mb-6 flex justify-center">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line-2 bg-surface px-3.5 py-2 font-mono text-[12.5px] shadow-xs"
        >
          <span>
            <span className="text-accent-ink">$ </span>
            <span className="text-ink">{c.cmd}</span>
          </span>
          {c.out && <span className="text-ink-3">{c.out}</span>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function DirectoryPanel({ step }: { step: number }) {
  const list = entries(step);
  return (
    <Panel title="directory /home/alice" icon={Folder} focus={step === 0 || step === 3 || step === 5}>
      <div className="grid gap-1">
        <AnimatePresence initial={false}>
          {list.map((e) => {
            const tone: Tone | null =
              e.state === 'new' ? 'accent' : e.state === 'removed' ? 'neutral' : e.state === 'broken' ? 'bad' : null;
            return (
              <motion.div
                key={e.name}
                layout="position"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 font-mono text-[12.5px] transition-colors duration-300 ${
                  e.state === 'new' || (step === 0 && e.name === 'notes.txt') ? 'bg-accent-soft' : 'bg-surface-2/60'
                }`}
              >
                <span className={`min-w-0 flex-1 truncate ${e.state === 'removed' ? 'text-ink-4 line-through' : 'text-ink'}`}>
                  {e.name}
                </span>
                {tone && e.state !== 'new' ? (
                  <Chip tone={tone}>{e.state === 'removed' ? 'removed' : 'broken'}</Chip>
                ) : null}
                <span className="tabular shrink-0 text-ink-3">→ {e.ino}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Panel>
  );
}

function InodePanels({ step }: { step: number }) {
  const links = step <= 2 ? 1 : step <= 4 ? 2 : step === 5 ? 1 : 0;
  const freed = step === 6;
  const linkHl = step === 3 || step === 5 || step === 6;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      <Panel
        title="inode 524301"
        icon={FileText}
        focus={step === 1}
        ghost={freed}
        badge={freed ? <Chip>freed</Chip> : undefined}
      >
        <Field k="type" v="regular file" />
        <Field k="owner" v="alice · group devs" />
        <Field k="mode" v="rw-r-----" />
        <Field k="size" v="9 bytes" />
        <Field k="links" v={<b className="font-semibold">{links}</b>} hl={linkHl} />
        <Field k="data" v="block 1204880" hl={step === 2} />
      </Panel>
      {step >= 4 ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <Panel
            title="inode 524877"
            icon={Link2}
            focus={step === 4}
            badge={step >= 5 ? <Chip tone="bad">notes.txt not found</Chip> : undefined}
          >
            <Field k="type" v="symbolic link" />
            <Field k="owner" v="alice" />
            <Field k="size" v="9 bytes" />
            <Field k="holds" v="the path “notes.txt”" hl={step === 4} />
          </Panel>
        </motion.div>
      ) : (
        <div className="hidden rounded-2xl border-[1.5px] border-dashed border-line-2 sm:block lg:hidden" />
      )}
    </div>
  );
}

const BLOCK_USED = new Set([0, 1, 3, 4, 8, 9, 10, 13, 16, 17]);
const FILE_BLOCK = 6;

function DataPanel({ step }: { step: number }) {
  const freed = step === 6;
  const items = Array.from({ length: 18 }, (_, i) => {
    if (i === FILE_BLOCK) return freed ? { key: String(i), empty: true } : { key: String(i), tone: 'accent' as Tone, active: step === 2 };
    return BLOCK_USED.has(i) ? { key: String(i) } : { key: String(i), empty: true };
  });
  return (
    <Panel title="disk blocks" icon={HardDrive} focus={step === 2}>
      <div className="flex flex-col items-center gap-2.5 py-1">
        <Cells items={items} cols={6} size={22} />
        <div className="text-center font-mono text-[11.5px] leading-snug text-ink-3">
          {freed ? (
            <>block 1204880: free again</>
          ) : (
            <>
              block 1204880: <span className="text-ink">"buy milk\n"</span>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

function NameInodeData() {
  return (
    <Figure title="What a filename really points to" steps={inodeSteps}>
      {(step) => (
        <div className="mx-auto max-w-[920px]">
          <CommandBar step={step} />
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_56px_minmax(0,1.1fr)_56px_minmax(0,0.8fr)] lg:items-center">
            <DirectoryPanel step={step} />
            <Flow label="inode no." on={step === 0 || step === 3} />
            <InodePanels step={step} />
            <Flow label="block no." on={step === 2} />
            <DataPanel step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the permission playground                                 */
/* ------------------------------------------------------------------ */

type Kind = 'file' | 'dir';
type Who = 'alice' | 'bob' | 'eve';
const CLASSES = [
  { key: 'owner', label: 'owner', sub: 'alice' },
  { key: 'group', label: 'group', sub: 'devs' },
  { key: 'others', label: 'others', sub: 'everyone else' },
] as const;
const LETTERS = ['r', 'w', 'x'] as const;
const VALUES = [4, 2, 1];

const PEOPLE: { who: Who; relation: string; cls: 0 | 1 | 2 }[] = [
  { who: 'alice', relation: 'the owner', cls: 0 },
  { who: 'bob', relation: 'in group devs', cls: 1 },
  { who: 'eve', relation: 'not in devs', cls: 2 },
];

const bit = (mode: number, cls: number, i: number) => (mode >> (8 - (cls * 3 + i))) & 1;
const digit = (mode: number, cls: number) => (mode >> (6 - cls * 3)) & 7;
const symbolic = (mode: number) =>
  [0, 1, 2].map((c) => LETTERS.map((l, i) => (bit(mode, c, i) ? l : '-')).join('')).join('');
const octal = (mode: number) => mode.toString(8).padStart(3, '0');

function abilities(kind: Kind, d: number) {
  const r = (d & 4) !== 0;
  const w = (d & 2) !== 0;
  const x = (d & 1) !== 0;
  return kind === 'file'
    ? [
        { label: 'read', ok: r },
        { label: 'change', ok: w },
        { label: 'run', ok: x },
      ]
    : [
        { label: 'list', ok: r },
        { label: 'add/delete', ok: w && x },
        { label: 'enter', ok: x },
      ];
}

function hint(mode: number, kind: Kind): { tone: Tone; text: React.ReactNode } {
  const g = digit(mode, 1);
  const o = digit(mode, 2);
  const u = digit(mode, 0);
  if (kind === 'file' ? o & 2 : (o & 3) === 3) {
    return {
      tone: 'bad',
      text:
        kind === 'file' ? (
          <>Anyone with an account on this machine can change this file. That’s almost never what you want.</>
        ) : (
          <>Anyone on this machine can add or delete files in this folder. (/tmp is like this, but with an extra safety bit.)</>
        ),
    };
  }
  if ((o & ~g) !== 0) {
    return {
      tone: 'warn',
      text: (
        <>
          Odd, but legal: bob gets fewer rights than eve here. As a member of devs he gets the group bits, and the kernel
          never falls back to the others bits.
        </>
      ),
    };
  }
  if (((g | o) & ~u) !== 0) {
    return {
      tone: 'warn',
      text: (
        <>
          Odd, but legal: alice gets fewer rights than other people here. As the owner, only the owner bits count for her.
          (She can always chmod it back, though.)
        </>
      ),
    };
  }
  if (kind === 'dir' && [u, g, o].some((d) => d & 6 && !(d & 1))) {
    return {
      tone: 'warn',
      text: <>Without x, a folder can’t be entered, and nothing inside it can be opened. r alone only lists the names.</>,
    };
  }
  return {
    tone: 'neutral',
    text: (
      <>
        Each digit is a sum: <b>r = 4</b>, <b>w = 2</b>, <b>x = 1</b>. So rw- is 4 + 2 = 6, and r-x is 4 + 1 = 5.
      </>
    ),
  };
}

function BitMatrix({ mode, onFlip, usedClass }: { mode: number; onFlip: (cls: number, i: number) => void; usedClass: number }) {
  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-[86px_repeat(3,40px)_32px] items-end gap-1.5 px-2 font-mono text-[11px] text-ink-4">
        <span />
        {LETTERS.map((l, i) => (
          <span key={l} className="text-center">
            {l} = {VALUES[i]}
          </span>
        ))}
        <span className="text-center">sum</span>
      </div>
      {CLASSES.map((c, ci) => {
        const used = ci === usedClass;
        return (
          <div
            key={c.key}
            className={`grid grid-cols-[86px_repeat(3,40px)_32px] items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-colors duration-300 ${
              used ? 'border-accent-line bg-accent-soft' : 'border-transparent'
            }`}
          >
            <span className="min-w-0 leading-tight">
              <span className={`block text-[13px] font-semibold ${used ? 'text-accent-ink' : 'text-ink'}`}>{c.label}</span>
              <span className="block truncate font-mono text-[10.5px] text-ink-3">{c.sub}</span>
            </span>
            {LETTERS.map((l, i) => {
              const on = bit(mode, ci, i) === 1;
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${c.label} ${l}`}
                  onClick={() => onFlip(ci, i)}
                  className={`grid size-10 place-items-center rounded-xl border-[1.5px] font-mono text-[17px] font-semibold transition-colors ${
                    on
                      ? 'border-accent-line bg-accent text-on-accent shadow-sm'
                      : 'border-dashed border-line-3 bg-surface text-ink-4 hover:border-line-3 hover:bg-surface-2'
                  }`}
                >
                  {on ? l : '-'}
                </button>
              );
            })}
            <span className="tabular text-center font-mono text-[20px] font-semibold text-ink">{digit(mode, ci)}</span>
          </div>
        );
      })}
    </div>
  );
}

function PersonCard({
  who,
  relation,
  kind,
  d,
  selected,
  onSelect,
}: {
  who: Who;
  relation: string;
  kind: Kind;
  d: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full min-w-0 items-center gap-3 rounded-2xl border-[1.5px] bg-surface px-3 py-2.5 text-left transition-[border-color,box-shadow] duration-300 ${
        selected ? `${TONES.accent.border} ${TONES.accent.ring}` : 'border-line-2 hover:border-line-3'
      }`}
    >
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-full ${selected ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-2'}`}
      >
        <User className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-semibold text-ink">{who}</span>
        <span className="block truncate text-[12px] text-ink-3">{relation}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:flex-wrap sm:justify-end">
        {abilities(kind, d).map((a) => (
          <Chip key={a.label} tone={a.ok ? 'ok' : 'neutral'} icon={a.ok ? Check : X} className={a.ok ? '' : 'opacity-60'}>
            {a.label}
          </Chip>
        ))}
      </span>
    </button>
  );
}

function Decision({ who, mode }: { who: Who; mode: number }) {
  const person = PEOPLE.find((p) => p.who === who)!;
  const bits = (cls: number) => symbolic(mode).slice(cls * 3, cls * 3 + 3);
  const lines: { q: React.ReactNode; a: React.ReactNode; final: boolean }[] = [
    {
      q: <>Does {who} own the file?</>,
      a: person.cls === 0 ? <>Yes → use the owner bits <b>{bits(0)}</b></> : 'No, alice does',
      final: person.cls === 0,
    },
  ];
  if (person.cls >= 1) {
    lines.push({
      q: <>Is {who} in the file’s group, devs?</>,
      a: person.cls === 1 ? <>Yes → use the group bits <b>{bits(1)}</b></> : 'No',
      final: person.cls === 1,
    });
  }
  if (person.cls === 2) {
    lines.push({ q: <>So {who} counts as “others”.</>, a: <>→ use the others bits <b>{bits(2)}</b></>, final: true });
  }
  return (
    <div className="rounded-2xl border border-line bg-surface-2/60 p-3">
      <div className="mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">
        The kernel’s check for {who}
      </div>
      <ol className="grid gap-1.5">
        {lines.map((l, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px] leading-snug">
            <span className="tabular font-mono text-[11px] text-ink-4">{i + 1}.</span>
            <span className="text-ink-2">{l.q}</span>
            <span className={`font-mono text-[12px] ${l.final ? 'text-accent-ink' : 'text-ink-3'}`}>{l.a}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const PRESETS = ['644', '640', '600', '755', '777'];

function PermissionLab() {
  const [mode, setMode] = useState(0o640);
  const [kind, setKind] = useState<Kind>('file');
  const [who, setWho] = useState<Who>('bob');
  const usedClass = PEOPLE.find((p) => p.who === who)!.cls;
  const h = hint(mode, kind);
  const name = kind === 'file' ? 'notes.txt' : 'shared';
  const lsLine =
    kind === 'file'
      ? `-${symbolic(mode)} 1 alice devs 9 Mar  3 10:12 notes.txt`
      : `d${symbolic(mode)} 2 alice devs 4096 Mar  3 10:12 shared`;

  return (
    <Figure
      title="Who may do what? Flip the bits"
      kind="play"
      onReset={() => {
        setMode(0o640);
        setKind('file');
        setWho('bob');
      }}
      controls={
        <Controls>
          <Segmented
            label="It’s a"
            options={[
              { value: 'file', label: 'file', icon: FileText },
              { value: 'dir', label: 'directory', icon: Folder },
            ]}
            value={kind}
            onChange={setKind}
          />
          <Segmented
            label="Common modes"
            options={PRESETS.map((p) => ({ value: p, label: p }))}
            value={octal(mode)}
            onChange={(v) => setMode(parseInt(v, 8))}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[920px] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col items-center gap-5">
          <div className="flex items-end gap-6">
            <div className="text-center">
              <div className="tabular font-mono text-[34px] font-semibold leading-none text-ink">{octal(mode)}</div>
              <div className="mt-1.5 text-[12px] text-ink-3">octal</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-[22px] font-semibold leading-none text-ink">
                <span className="text-ink-4">{kind === 'file' ? '-' : 'd'}</span>
                {symbolic(mode)}
              </div>
              <div className="mt-2.5 text-[12px] text-ink-3">symbolic</div>
            </div>
          </div>
          <BitMatrix
            mode={mode}
            usedClass={usedClass}
            onFlip={(cls, i) => setMode((m) => m ^ (1 << (8 - (cls * 3 + i))))}
          />
          <div className="w-full max-w-[360px] overflow-x-auto rounded-xl bg-surface-2/70 px-3 py-2 font-mono text-[11.5px] text-ink-2">
            <div className="whitespace-pre text-ink-3">$ ls -l{kind === 'dir' ? 'd' : ''} {name}</div>
            <div className="whitespace-pre">{lsLine}</div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">Who’s asking?</div>
          {PEOPLE.map((p) => (
            <PersonCard
              key={p.who}
              who={p.who}
              relation={p.relation}
              kind={kind}
              d={digit(mode, p.cls)}
              selected={who === p.who}
              onSelect={() => setWho(p.who)}
            />
          ))}
          <Decision who={who} mode={mode} />
        </div>
      </div>
      <SceneLabel className={`mx-auto max-w-[620px] !text-[13.5px] ${h.tone === 'neutral' ? '' : TONES[h.tone].text}`}>
        {h.text}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: file descriptors and redirection                          */
/* ------------------------------------------------------------------ */

type Target = 'terminal' | 'file' | 'null';
const TARGET: Record<Target, { label: string; sub: string; icon: LucideIcon }> = {
  terminal: { label: 'terminal', sub: '/dev/pts/0', icon: Monitor },
  file: { label: 'out.txt', sub: 'a file', icon: FileText },
  null: { label: '/dev/null', sub: 'discards it', icon: Trash2 },
};

const REDIRS: { key: string; suffix: string; fd1: Target; fd2: Target; text: React.ReactNode }[] = [
  {
    key: 'none',
    suffix: '',
    fd1: 'terminal',
    fd2: 'terminal',
    text: (
      <>
        By default all three point at your terminal. The listing goes to fd 1, the error to fd 2, and both show up on
        your screen.
      </>
    ),
  },
  {
    key: 'out',
    suffix: ' > out.txt',
    fd1: 'file',
    fd2: 'terminal',
    text: (
      <>
        Before starting ls, the shell points <b>fd 1</b> at out.txt. ls has no idea: it writes to fd 1 as always. The
        error still reaches your screen.
      </>
    ),
  },
  {
    key: 'null',
    suffix: ' 2> /dev/null',
    fd1: 'terminal',
    fd2: 'null',
    text: (
      <>
        <b>fd 2</b> goes to /dev/null, a special file that throws away everything written to it. The error vanishes; the
        listing still prints.
      </>
    ),
  },
  {
    key: 'both',
    suffix: ' > out.txt 2>&1',
    fd1: 'file',
    fd2: 'file',
    text: (
      <>
        Read left to right: fd 1 → out.txt, then <code>2&gt;&amp;1</code> makes fd 2 point wherever fd 1 points{' '}
        <i>now</i>. Both land in the file.
      </>
    ),
  },
  {
    key: 'swapped',
    suffix: ' 2>&1 > out.txt',
    fd1: 'file',
    fd2: 'terminal',
    text: (
      <>
        Order matters. <code>2&gt;&amp;1</code> runs first, while fd 1 is still the terminal, so fd 2 stays on the
        terminal. Only then does fd 1 move to out.txt.
      </>
    ),
  },
];

const OUT_LINE = 'notes.txt';
const ERR_LINE = "ls: cannot access 'nope.txt': No such file or directory";

function FdRow({ fd, name, target, inbound, changed }: { fd: number; name: string; target: Target; inbound?: boolean; changed: boolean }) {
  const t = TARGET[target];
  return (
    <Row stack={false} gap={2} justify="start" className="w-full">
      <div className="w-[84px] shrink-0 rounded-xl border border-line-2 bg-surface px-2.5 py-1.5 font-mono leading-tight">
        <div className="text-[13px] font-semibold text-ink">fd {fd}</div>
        <div className="text-[10.5px] text-ink-3">{name}</div>
      </div>
      <Arrow dir={inbound ? 'left' : 'right'} active={changed} />
      <div className="min-w-0">
        <Node icon={t.icon} label={t.label} sub={t.sub} size="sm" active={changed} />
      </div>
    </Row>
  );
}

function OutputBox({ title, icon: Icon, lines, focus }: { title: string; icon: LucideIcon; lines: { text: string; err: boolean }[]; focus: boolean }) {
  return (
    <div className={`rounded-2xl border-[1.5px] p-3 transition-colors duration-300 ${focus ? 'border-accent-line' : 'border-line-2'} bg-surface`}>
      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">
        <Icon className="size-3.5" />
        {title}
      </div>
      <div className="min-h-[44px] font-mono text-[11.5px] leading-relaxed">
        <AnimatePresence initial={false}>
          {lines.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-ink-4">
              (nothing)
            </motion.div>
          ) : (
            lines.map((l) => (
              <motion.div
                key={l.text}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`break-words ${l.err ? 'text-bad' : 'text-ink'}`}
              >
                {l.text}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FdLab() {
  const [key, setKey] = useState('none');
  const r = REDIRS.find((x) => x.key === key)!;
  // GNU ls reports missing arguments first, then prints the listing.
  const screen = [
    ...(r.fd2 === 'terminal' ? [{ text: ERR_LINE, err: true }] : []),
    ...(r.fd1 === 'terminal' ? [{ text: OUT_LINE, err: false }] : []),
  ];
  const file = [
    ...(r.fd2 === 'file' ? [{ text: ERR_LINE, err: true }] : []),
    ...(r.fd1 === 'file' ? [{ text: OUT_LINE, err: false }] : []),
  ];
  const usesFile = r.fd1 === 'file' || r.fd2 === 'file';
  return (
    <Figure
      title="Where do a program’s outputs go?"
      kind="play"
      onReset={() => setKey('none')}
      controls={
        <Controls>
          <Segmented
            label="Redirection"
            size="sm"
            options={REDIRS.map((x) => ({ value: x.key, label: x.suffix.trim() || 'none' }))}
            value={key}
            onChange={setKey}
          />
        </Controls>
      }
    >
      <div className="mx-auto max-w-[860px]">
        <div className="mb-6 flex justify-center">
          <div className="max-w-full rounded-xl border border-line-2 bg-surface px-3.5 py-2 font-mono text-[12.5px] shadow-xs">
            <span className="text-accent-ink">$ </span>
            <span className="text-ink">ls notes.txt nope.txt</span>
            <span className="font-semibold text-accent-ink">{r.suffix}</span>
          </div>
        </div>
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="grid gap-2.5">
            <FdRow fd={0} name="stdin" target="terminal" inbound changed={false} />
            <FdRow fd={1} name="stdout" target={r.fd1} changed={r.fd1 !== 'terminal'} />
            <FdRow fd={2} name="stderr" target={r.fd2} changed={r.fd2 !== 'terminal'} />
          </div>
          <div className="grid gap-3">
            <OutputBox title="your screen" icon={Monitor} lines={screen} focus={false} />
            <OutputBox title="out.txt" icon={FileText} lines={file} focus={usesFile} />
          </div>
        </div>
        <SceneLabel className="mx-auto min-h-[3em] max-w-[620px] !text-[13.5px]">{r.text}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function FilesAndPermissions() {
  return (
    <>
      <Lead>
        On Linux a file’s name isn’t part of the file. The name is just a label in a directory, pointing at an{' '}
        <b>inode</b>: the record that holds the file’s owner, its permissions and where its data lives. Once you see that,
        links, deleting and “disk full, but I deleted the file!” all make sense.
      </Lead>

      <h2>A filename is not the file</h2>
      <p>
        Every file on a Linux file system has an{' '}
        <Term def="Short for “index node”: the record for one file. It holds the owner, group, permissions, size, timestamps, link count and the list of data blocks, but not the name.">
          inode
        </Term>
        , a numbered record with everything about the file except its name. A directory is itself a small file: a list of
        names and the inode number each one points to. Opening <code>/home/alice/notes.txt</code> means walking that chain:
        look up the name, get the inode, follow it to the data.
      </p>

      <NameInodeData />

      <p>
        So a file can have many names (hard links), and deleting a name is not the same as deleting the data. The kernel
        frees the data only when the inode’s link count reaches zero <i>and</i> no process has the file open.
      </p>

      <CodeBlock
        lang="bash"
        title="look at the inode behind a name"
        code={`$ ls -li notes.txt
524301 -rw-r----- 1 alice devs 9 Mar  3 10:12 notes.txt
$ stat notes.txt
  File: notes.txt
  Size: 9               Blocks: 8          IO Block: 4096   regular file
Device: 259,2   Inode: 524301      Links: 1
Access: (0640/-rw-r-----)  Uid: ( 1000/   alice)   Gid: ( 1001/    devs)`}
      />

      <Table
        head={['', 'Hard link', 'Symbolic link']}
        rows={[
          ['Made with', <code key="h">ln target name</code>, <code key="s">ln -s target name</code>],
          ['Points to', 'The inode itself', 'A path, looked up each time'],
          ['Across disks', 'No: inode numbers are per file system', 'Yes'],
          ['To a directory', 'No', 'Yes'],
          ['If the original name is removed', 'Keeps working', 'Breaks (“dangling”)'],
        ]}
      />

      <Warning title="Deleted, but the disk is still full">
        If a process still has a file open, <code>rm</code> only removes the name. The space comes back when the process
        closes the file. This is the classic “I deleted a 40 GB log and <code>df</code> still says the disk is full”:{' '}
        <code>du</code> can’t find it because it has no name, but nginx is still writing to it. Find such files with{' '}
        <code>sudo lsof +L1</code> and restart the process holding them. Next time, empty a busy log instead of deleting
        it: <code>: &gt; big.log</code>.
      </Warning>

      <h2>Who may do what: owner, group, others</h2>
      <p>
        Every inode stores an owner, a group and nine permission bits: read, write and execute (<b>r</b>, <b>w</b>,{' '}
        <b>x</b>) for three classes of people. The <b>owner</b> is one user. The <b>group</b> is a named set of users, like{' '}
        <i>devs</i>. <b>Others</b> means everyone else.
      </p>
      <p>
        On every <code>open</code>, the kernel picks exactly <b>one</b> class for you: the owner bits if you own the file,
        otherwise the group bits if you’re in its group, otherwise the others bits. It never combines them. Try it:
      </p>

      <PermissionLab />

      <p>
        For a directory the same bits mean slightly different things. <b>r</b> lets you list the names, <b>x</b> lets you
        enter it and reach the files inside, and <b>w</b> lets you create, rename or delete entries (with x as well). That’s
        why deleting a file depends on the directory’s permissions, not the file’s.
      </p>
      <p>
        One user ignores all of this:{' '}
        <Term def="The superuser, with user ID 0. The kernel skips read and write permission checks for root.">root</Term>
        . The kernel lets root read and write any file regardless of its bits, and run any file that has at least one x bit
        set.
      </p>

      <CodeBlock
        lang="bash"
        title="changing permissions and owners"
        code={`$ chmod 640 notes.txt            # rw-r-----, as digits
$ chmod u=rw,g=r,o= notes.txt     # the same, with letters
$ chmod g+w notes.txt             # add one bit, leave the rest alone
$ chmod +x deploy.sh              # make a script runnable
$ sudo chown bob:devs notes.txt   # give it to bob (needs root)`}
      />

      <h2>Open files are just numbers</h2>
      <p>
        When a process opens a file, the kernel hands back a small number called a{' '}
        <Term def="A small integer that a process uses to refer to an open file, pipe, socket or device. The kernel keeps the real details in a per-process table.">
          file descriptor
        </Term>{' '}
        (fd). From then on the program says “read from 3” or “write to 1”, never the name. Every process starts with three
        already open: <b>0</b> standard input, <b>1</b> standard output and <b>2</b> standard error.
      </p>
      <p>
        That’s also how “everything is a file” works in practice. Your terminal, a pipe, a network socket and
        /dev/null are all things you can hold as an fd and call <code>read</code> and <code>write</code> on. Shell
        redirection just points 0, 1 or 2 somewhere else before the program starts:
      </p>

      <FdLab />

      <CodeBlock
        lang="bash"
        title="see a process’s open files"
        code={`$ ls -l /proc/$$/fd           # $$ is this shell's own PID
total 0
lrwx------ 1 alice alice 64 Mar  3 10:15 0 -> /dev/pts/0
lrwx------ 1 alice alice 64 Mar  3 10:15 1 -> /dev/pts/0
lrwx------ 1 alice alice 64 Mar  3 10:15 2 -> /dev/pts/0
lrwx------ 1 alice alice 64 Mar  3 10:15 255 -> /dev/pts/0`}
      />

      <Analogy title="A coat check">
        Opening a file is like checking a coat: you get a numbered ticket (the fd), and from then on you only show the
        ticket. Redirection is the shell changing what hangs on hook 1 before the program arrives. The program shows
        ticket 1 as always and never notices.
      </Analogy>

      <Deeper title="The three extra bits: setuid, setgid and sticky">
        <p>
          The mode has three more bits in front, which is why you sometimes see four digits, as in <code>chmod 4755</code>.
        </p>
        <p>
          <b>setuid (4)</b>: the program runs as the file’s owner, not as you. <code>/usr/bin/passwd</code> is{' '}
          <code>-rwsr-xr-x root</code>, so it runs as root and can update <code>/etc/shadow</code>, which you can’t touch
          directly. The <code>s</code> replaces the owner’s x.
        </p>
        <p>
          <b>setgid (2)</b>: on a directory, new files inherit the directory’s group instead of yours. Handy for shared team
          folders.
        </p>
        <p>
          <b>sticky (1)</b>: on a directory, only a file’s owner may delete or rename it, even if others can write to the
          directory. <code>/tmp</code> is <code>drwxrwxrwt</code>: everyone can create files there, but nobody can delete
          yours.
        </p>
        <p>
          And new files don’t start at 777. Programs ask for 666 (files) or 777 (directories), and the kernel removes the
          bits in your <code>umask</code>. With the usual umask of 022, that gives 644 and 755.
        </p>
      </Deeper>

      <Quiz
        question="notes.txt has mode 604 (rw----r--), owner alice, group devs. bob is in devs. Can bob read it?"
        options={[
          'Yes: others may read it, and bob counts as one of the others.',
          'No: bob matches the group class, and the group bits are ---.',
          'Yes: group members always get at least the others permissions.',
          'Only if the directory it’s in is readable by bob.',
        ]}
        answer={1}
        explain="The kernel picks exactly one class: owner, else group, else others. bob is in devs, so only the group bits apply, and they are empty. It never falls back to the others bits, so here a stranger can read what bob can’t."
      />

      <Takeaways
        items={[
          <>
            A file is an <b>inode</b>: owner, permissions, size and data blocks. Names are directory entries pointing at
            it. Hard links add names; symbolic links store a path.
          </>,
          <>
            Permissions are r, w and x for the <b>owner</b>, the <b>group</b> and <b>others</b>. The kernel uses exactly
            one of the three. In octal, r = 4, w = 2, x = 1: 640 is rw-r-----.
          </>,
          <>
            Programs use open files through <b>file descriptors</b>. 0, 1 and 2 are input, output and errors, and
            redirection just points them somewhere else.
          </>,
        ]}
      />
    </>
  );
}
