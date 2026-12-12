import React from 'react';
import { Cog, Database, Globe, HardDrive, MemoryStick, Microchip, ShieldCheck, SquareTerminal, Wrench } from 'lucide-react';
import { Chip, Figure, Node, Token } from '../../../learn';
import { Band, Boundary, Lift, Machine } from './parts';

const steps = [
  <>
    A program wants to read <b>notes.txt</b>. But programs run in <b>user space</b>, where they can’t touch the disk.
  </>,
  <>
    So it makes a <b>system call</b>: a request that crosses the locked boundary into the <b>kernel</b>.
  </>,
  <>
    The kernel checks the rules first. Is alice allowed to read this file? <b>Yes.</b>
  </>,
  <>
    Only the kernel drives hardware. It asks the <b>disk</b> for the file’s bytes.
  </>,
  <>
    The bytes are copied back across the boundary and the program carries on. Every program on Linux works this way.
  </>,
];

/** Where the request (and later the data) is at each step. */
const AT = ['program', 'kernel', 'kernel', 'disk', 'program'] as const;

/** Three columns whose middle one lines up in every band, so the token travels straight up and down. */
const ROW = 'grid items-center justify-items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]';

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const at = AT[step];
        const token = <Token layoutId="linux-hero-token">{step >= 3 ? '“buy milk”' : 'read notes.txt'}</Token>;
        const checked = step >= 2;
        return (
          <div className="mx-auto w-full max-w-[540px]">
            <Machine>
              <Band label="user space" hint="your programs" edge="top" active={step === 0 || step === 4}>
                <div className={ROW}>
                  <div className="hidden sm:block sm:justify-self-end lg:hidden xl:block">
                    <Node icon={Globe} label="nginx" size="sm" dim />
                  </div>
                  <Lift on={at === 'program'}>
                    <Node
                      icon={SquareTerminal}
                      label="cat notes.txt"
                      sub="run by alice"
                      size="sm"
                      active={step === 0 || step === 4}
                      slot={at === 'program' ? token : undefined}
                    />
                  </Lift>
                  <div className="hidden sm:block sm:justify-self-start lg:hidden xl:block">
                    <Node icon={Database} label="postgres" size="sm" dim />
                  </div>
                </div>
              </Band>

              <Boundary active={step === 1 || step === 4} />

              <Band label="kernel space" hint="full control" shade={1} active={step >= 1 && step <= 3}>
                <div className={ROW}>
                  <div className="order-2 sm:order-1 sm:justify-self-end">
                    <Chip tone={checked ? 'ok' : 'neutral'} icon={ShieldCheck}>
                      {checked ? 'allowed ✓' : 'permissions'}
                    </Chip>
                  </div>
                  <Lift on={at === 'kernel'} className="order-1 sm:order-2">
                    <Node
                      icon={Cog}
                      label="Linux kernel"
                      sub="one per machine"
                      size="sm"
                      active={step === 1 || step === 2}
                      slot={at === 'kernel' ? token : undefined}
                    />
                  </Lift>
                  <div className="order-3 sm:justify-self-start">
                    <Chip tone={step === 3 ? 'accent' : 'neutral'} icon={Wrench}>
                      drivers
                    </Chip>
                  </div>
                </div>
              </Band>

              <Band label="hardware" shade={2} edge="bottom" divider active={step === 3}>
                <div className={ROW}>
                  <div className="hidden sm:block sm:justify-self-end">
                    <Node icon={Microchip} label="CPU" size="sm" dim />
                  </div>
                  <Lift on={at === 'disk'}>
                    <Node
                      icon={HardDrive}
                      label="disk"
                      sub="notes.txt lives here"
                      size="sm"
                      active={step === 3}
                      slot={at === 'disk' ? token : undefined}
                    />
                  </Lift>
                  <div className="hidden sm:block sm:justify-self-start">
                    <Node icon={MemoryStick} label="RAM" size="sm" dim />
                  </div>
                </div>
              </Band>
            </Machine>
          </div>
        );
      }}
    </Figure>
  );
}
