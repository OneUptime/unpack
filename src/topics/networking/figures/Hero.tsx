import React from 'react';
import { motion } from 'framer-motion';
import { BookUser, Laptop, Lock, Server } from 'lucide-react';
import { Figure, Node, Stat, Token } from '../../../learn';

const steps = [
  <>
    <b>DNS</b> first: the browser asks a resolver where example.com lives. The answer is an address,{' '}
    <b>203.0.113.10</b>.
  </>,
  <>
    <b>TCP</b> opens a connection: SYN, SYN-ACK, ACK. One full round trip before any data can move.
  </>,
  <>
    <b>TLS</b> swaps keys and checks the server’s certificate. From here on, everything on the wire is encrypted.
  </>,
  <>
    <b>HTTP</b> finally asks for the page: <code>GET /</code>. The server gets to work.
  </>,
  <>
    <b>200 OK.</b> The page arrives, about 140 ms after you pressed Enter.
  </>,
];

/** A message crossing a wire. `back` = from the far end towards the browser. */
interface Trip {
  label: React.ReactNode;
  back?: boolean;
}

const DNS_TRIPS: Trip[] = [{ label: 'example.com?' }, { label: '203.0.113.10', back: true }];

const WIRE_TRIPS: Trip[][] = [
  [],
  [{ label: 'SYN' }, { label: 'SYN-ACK', back: true }, { label: 'ACK' }],
  [{ label: 'hello + key' }, { label: 'key + cert', back: true }],
  [{ label: 'GET /' }],
  [{ label: '200 OK', back: true }],
];

const PHASES = [
  { key: 'dns', label: 'DNS', ms: 20 },
  { key: 'tcp', label: 'TCP', ms: 30 },
  { key: 'tls', label: 'TLS', ms: 30 },
  { key: 'http', label: 'HTTP', ms: 60 },
];
const PHASE_OF_STEP = [0, 1, 2, 3, 3];
const ELAPSED = [20, 50, 80, 110, 140];

const TRIP_SECONDS = 0.95;
const TRIP_GAP = 0.18;

function Wire({
  vertical = false,
  trips,
  connected,
  secure = false,
  runKey,
}: {
  vertical?: boolean;
  trips: Trip[];
  connected: boolean;
  secure?: boolean;
  runKey: number;
}) {
  return (
    <div className={vertical ? 'relative mx-auto h-16 w-20' : 'relative h-16 w-full min-w-[96px]'}>
      {/* the secure tunnel (TLS) */}
      {!vertical && (
        <motion.div
          className="absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 rounded-full border border-accent-line bg-accent-soft"
          initial={false}
          animate={{ opacity: secure ? 1 : 0, scaleX: secure ? 1 : 0.6 }}
          transition={{ type: 'spring', stiffness: 160, damping: 22 }}
        />
      )}
      {!vertical && (
        <motion.span
          className="absolute left-1/2 top-[calc(50%+18px)] inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap font-mono text-[10px] text-accent-ink"
          initial={false}
          animate={{ opacity: secure ? 1 : 0 }}
        >
          <Lock className="size-3" /> encrypted
        </motion.span>
      )}

      {/* the line itself */}
      <div
        className={[
          'absolute rounded-full transition-colors duration-500',
          vertical ? 'left-1/2 top-0 h-full w-[2px] -translate-x-1/2' : 'left-0 top-1/2 h-[2px] w-full -translate-y-1/2',
          connected ? 'bg-accent' : vertical ? 'dash-y text-line-3' : 'dash-x text-line-3',
        ].join(' ')}
      />

      {/* the messages */}
      {trips.map((t, i) => {
        const delay = 0.25 + i * (TRIP_SECONDS + TRIP_GAP);
        const move = { duration: TRIP_SECONDS, delay, ease: 'easeInOut' as const };
        const fade = { duration: TRIP_SECONDS, delay, times: [0, 0.12, 0.85, 1] };
        const token = <Token tone={t.back ? 'info' : 'accent'}>{t.label}</Token>;
        if (vertical) {
          // The browser sits below this wire, so an outgoing message travels upwards.
          const from = t.back ? '0%' : '100%';
          const to = t.back ? '100%' : '0%';
          return (
            <motion.div
              key={`${runKey}-${i}`}
              className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
              initial={{ top: from, opacity: 0 }}
              animate={{ top: [from, to], opacity: [0, 1, 1, 0] }}
              transition={{ top: move, opacity: fade }}
            >
              {token}
            </motion.div>
          );
        }
        const from = t.back ? '100%' : '0%';
        const to = t.back ? '0%' : '100%';
        return (
          <motion.div
            key={`${runKey}-${i}`}
            className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
            initial={{ left: from, opacity: 0 }}
            animate={{ left: [from, to], opacity: [0, 1, 1, 0] }}
            transition={{ left: move, opacity: fade }}
          >
            {token}
          </motion.div>
        );
      })}
    </div>
  );
}

function PhaseStrip({ step }: { step: number }) {
  const phase = PHASE_OF_STEP[step];
  return (
    <div className="mt-7 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex gap-1.5">
        {PHASES.map((p, i) => {
          const state = i < phase ? 'done' : i === phase ? 'now' : 'todo';
          return (
            <div
              key={p.key}
              className={[
                'flex w-[54px] flex-col items-center rounded-lg border px-1 py-1.5 transition-colors duration-300',
                state === 'now'
                  ? 'border-transparent bg-accent text-on-accent shadow-[0_0_0_4px_var(--accent-soft)]'
                  : state === 'done'
                    ? 'border-accent-line bg-accent-soft text-accent-ink'
                    : 'border-dashed border-line-2 text-ink-4',
              ].join(' ')}
            >
              <span className="font-mono text-[11px] font-semibold leading-none">{p.label}</span>
              <span className="mt-1 font-mono text-[10px] leading-none opacity-80">~{p.ms} ms</span>
            </div>
          );
        })}
      </div>
      <Stat
        size="sm"
        className="items-end text-right"
        value={
          <motion.span key={step} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="inline-block">
            {ELAPSED[step]} ms
          </motion.span>
        }
        label="since you pressed Enter"
      />
    </div>
  );
}

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => (
        <div className="mx-auto w-full max-w-[500px]">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1.5">
            <div className="col-start-1 row-start-1 grid">
              <Node icon={BookUser} label="DNS" sub="resolver" size="sm" stacked active={step === 0} dim={step > 0} />
            </div>
            <div className="col-start-1 row-start-2">
              <Wire vertical trips={step === 0 ? DNS_TRIPS : []} connected={step === 0} runKey={step} />
            </div>
            <div className="col-start-1 row-start-3 grid">
              <Node
                icon={Laptop}
                label="Browser"
                sub={step === 4 ? 'page loaded' : 'example.com'}
                size="sm"
                stacked
                active={step === 0 || step === 4}
                status={step === 4 ? 'ok' : undefined}
              />
            </div>
            <div className="col-start-2 row-start-3">
              <Wire trips={WIRE_TRIPS[step]} connected={step >= 1} secure={step >= 2} runKey={step} />
            </div>
            <div className="col-start-3 row-start-3 grid">
              <Node
                icon={Server}
                label="Server"
                sub="203.0.113.10"
                size="sm"
                stacked
                active={step >= 1 && step <= 3}
                dim={step === 0}
              />
            </div>
          </div>
          <PhaseStrip step={step} />
        </div>
      )}
    </Figure>
  );
}
