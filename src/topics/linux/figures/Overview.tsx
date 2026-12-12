import React from 'react';
import { Database, EthernetPort, Globe, HardDrive, MemoryStick, Microchip, SquareTerminal } from 'lucide-react';
import { Brick, Chip, CodeCard, Figure, Node, Token } from '../../../learn';
import { linux } from '../meta';
import { Band, Boundary, Facts, Machine, StepPanel, strace } from './parts';

const steps = [
  <>
    At the bottom is the <b>hardware</b>: a CPU that runs instructions, RAM that holds data while programs work, a disk
    that keeps files, and a network card.
  </>,
  <>
    Linux itself is the <b>kernel</b>: the one program in charge of all that hardware. It shares out CPU time and
    memory, and runs the files and the network.
  </>,
  <>
    Your programs run above it, in <b>user space</b>. A running program is a <b>process</b>: it has an ID (a PID), its
    own memory and an owner.
  </>,
  <>
    Processes can’t touch the hardware. They ask the kernel with <b>system calls</b>: open this file, read it, send these
    bytes, give me memory.
  </>,
  <>
    The kernel shows almost everything as a <b>file</b>: documents, but also disks, terminals and even running
    processes. The same tools work on all of them.
  </>,
  <>
    Every file and process has an <b>owner</b>, and <b>permissions</b> say who may read, write or run what. alice may
    read her notes; nginx may not.
  </>,
  <>
    That’s Linux: hardware, one kernel in charge, processes that ask it for everything, and files and permissions on
    top. Each lesson zooms into one piece.
  </>,
];

const PROCS = [
  { key: 'nginx', name: 'nginx', pid: 812, user: 'www-data', icon: Globe, call: 'send()' },
  { key: 'postgres', name: 'postgres', pid: 1031, user: 'postgres', icon: Database, call: 'write()' },
  { key: 'bash', name: 'bash', pid: 2210, user: 'alice', icon: SquareTerminal, call: 'read()' },
];

const KERNEL = ['scheduler', 'memory', 'files', 'network'];

const HARDWARE = [
  { label: 'CPU', icon: Microchip },
  { label: 'RAM', icon: MemoryStick },
  { label: 'disk', icon: HardDrive },
  { label: 'network', icon: EthernetPort },
];

function Map({ step }: { step: number }) {
  return (
    <Machine className="mx-auto max-w-[480px]">
      <Band label="user space" hint="processes" edge="top" ghost={step < 2} active={step === 2}>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {PROCS.map((p) => {
            const allowed = step === 5 && p.key === 'bash';
            const denied = step === 5 && p.key === 'nginx';
            const slot =
              step === 3 ? (
                <Token>{p.call}</Token>
              ) : allowed ? (
                <Token tone="ok">read notes.txt ✓</Token>
              ) : denied ? (
                <Token tone="bad">read notes.txt ✗</Token>
              ) : undefined;
            return (
              <Node
                key={p.key}
                icon={p.icon}
                label={p.name}
                sub={`PID ${p.pid}`}
                size="sm"
                stacked
                active={step === 2 || allowed || denied}
                tone={denied ? 'bad' : allowed ? 'ok' : 'neutral'}
                slot={slot}
              >
                <Chip tone={step === 5 ? 'accent' : 'neutral'}>{p.user}</Chip>
              </Node>
            );
          })}
        </div>
      </Band>

      <Boundary active={step === 3} ghost={step < 3} />

      <Band label="kernel" hint="Linux" shade={1} ghost={step < 1} active={step === 1}>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {KERNEL.map((k) => (
            <Brick key={k} label={k} size="sm" state={step === 4 && k === 'files' ? 'active' : 'normal'} />
          ))}
        </div>
      </Band>

      <Band label="hardware" shade={2} edge="bottom" divider active={step === 0}>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {HARDWARE.map((h) => (
            <Brick key={h.label} icon={h.icon} label={h.label} size="sm" />
          ))}
        </div>
      </Band>
    </Machine>
  );
}

const PS = `    PID USER     COMMAND
      1 root     systemd
    812 www-data nginx
   1031 postgres postgres
   2210 alice    bash`;

const CALLS = [
  strace('openat(AT_FDCWD, "notes.txt", O_RDONLY)', 3),
  strace('read(3, "buy milk\\n", 131072)', 9),
  strace('write(1, "buy milk\\n", 9)', 9),
  strace('close(3)', 0),
].join('\n');

const PERMS = `$ ls -l notes.txt
-rw-r----- 1 alice devs 9 Mar  3 10:12 notes.txt
$ sudo -u www-data cat notes.txt
cat: notes.txt: Permission denied`;

function Zoom({ step }: { step: number }) {
  let title: React.ReactNode;
  let body: React.ReactNode;
  switch (step) {
    case 0:
      title = 'A small server';
      body = (
        <Facts
          keyWidth={72}
          rows={[
            ['CPU', '4 cores'],
            ['RAM', '16 GB'],
            ['disk', '500 GB SSD'],
            ['network', '1 Gb/s'],
          ]}
        />
      );
      break;
    case 1:
      title = 'What the kernel decides';
      body = (
        <Facts
          rows={[
            ['scheduler', 'which process runs on each CPU core, and for how long'],
            ['memory', 'which process owns which part of RAM'],
            ['files', 'where every file’s bytes are on the disk'],
            ['network', 'which process each packet belongs to'],
          ]}
        />
      );
      break;
    case 2:
      title = 'Running processes';
      body = <CodeCard title="ps -eo pid,user,comm" code={PS} highlight={[3, 4, 5]} />;
      break;
    case 3:
      title = 'cat notes.txt, as system calls';
      body = <CodeCard title="what cat asks the kernel" code={CALLS} />;
      break;
    case 4:
      title = 'Everything is a file';
      body = (
        <Facts
          keyWidth={168}
          rows={[
            ['/home/alice/notes.txt', 'a document'],
            ['/dev/nvme0n1', 'the whole disk'],
            ['/dev/tty1', 'a terminal'],
            ['/proc/1031/', 'the running postgres process'],
            ['/sys/class/net/eth0/', 'the network card'],
          ]}
        />
      );
      break;
    case 5:
      title = 'Permissions at work';
      body = <CodeCard title="bash" code={PERMS} highlight={[4]} />;
      break;
    default:
      title = 'The course, piece by piece';
      body = (
        <Facts
          keyWidth={20}
          rows={linux.lessons.map(
            (l, i) =>
              [
                String(i + 1),
                <>
                  <b>{l.short}</b> · {l.title}
                </>,
              ] as [string, React.ReactNode],
          )}
        />
      );
  }
  return (
    <StepPanel id={step} title={title} className="mx-auto w-full max-w-[480px] min-h-[220px] lg:min-h-0">
      {body}
    </StepPanel>
  );
}

export function Overview() {
  return (
    <Figure title="Linux in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[320px] items-center justify-center">
          <div className="grid w-full max-w-[960px] items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <Map step={step} />
            <Zoom step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}
