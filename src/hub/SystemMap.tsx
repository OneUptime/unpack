import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Check, MousePointerClick } from 'lucide-react';
import { SITES, type TopicSlug } from '../data/sites';
import { Figure } from '../figures/Figure';
import { ArrowHead, Token } from '../figures/scene';
import { accentStyle } from '../shell/accent';
import { SiteIcon } from '../shell/Brand';
import { Link } from '../shell/Link';

// One click, eleven courses: the hub's signature figure. A single purchase
// travels through the stack, and every box it touches is a course.

type Part = TopicSlug | 'you';

interface MapStep {
  text: React.ReactNode;
  on: Part[];
  token?: { at: Part; label: string; tone?: 'accent' | 'ok' };
}

const STEPS: MapStep[] = [
  {
    on: ['you'],
    token: { at: 'you', label: 'click' },
    text: (
      <>
        You click <b>Buy</b>. Your browser turns that click into a request: a few lines of text saying what you want.
      </>
    ),
  },
  {
    on: ['networking'],
    token: { at: 'networking', label: 'HTTPS' },
    text: (
      <>
        <b>Networking</b> gets it there. DNS finds the shop’s address, TCP and TLS open a private connection, and the
        request crosses the internet in packets.
      </>
    ),
  },
  {
    on: ['kubernetes'],
    token: { at: 'kubernetes', label: 'route' },
    text: (
      <>
        It reaches a <b>Kubernetes</b> cluster, which runs several copies of the shop’s app and hands your request to a
        healthy one.
      </>
    ),
  },
  {
    on: ['docker'],
    token: { at: 'docker', label: 'POST /buy' },
    text: (
      <>
        Each copy runs in a <b>Docker</b> container: the app and everything it needs, packaged so it runs the same on any
        machine.
      </>
    ),
  },
  {
    on: ['linux'],
    token: { at: 'linux', label: 'PID 1' },
    text: (
      <>
        And a container is really just a <b>Linux</b> process, sharing the server’s CPU, memory and disk with its
        neighbours.
      </>
    ),
  },
  {
    on: ['postgres'],
    token: { at: 'postgres', label: 'INSERT' },
    text: (
      <>
        The app saves your order in <b>PostgreSQL</b>, which makes sure it is never lost, even if the power fails a moment
        later.
      </>
    ),
  },
  {
    on: ['you'],
    token: { at: 'you', label: '180 ms', tone: 'ok' },
    text: (
      <>
        The reply travels back the same way. From click to “Order placed” took about <b>180 milliseconds</b>.
      </>
    ),
  },
  {
    on: ['terraform'],
    text: (
      <>
        None of it was set up by hand. <b>Terraform</b> created the network, the cluster and the database from code the
        team reviews like any other change.
      </>
    ),
  },
  {
    on: ['opentelemetry', 'prometheus'],
    text: (
      <>
        Meanwhile <b>OpenTelemetry</b> recorded your request’s path as a trace, and <b>Prometheus</b> counted it, with
        every other request, as metrics.
      </>
    ),
  },
  {
    on: ['observability', 'sre'],
    text: (
      <>
        So when checkout gets slow, <b>observability</b> lets the team ask why, and <b>SRE</b> decides how reliable it
        must be and what to do when it isn’t.
      </>
    ),
  },
  {
    on: ['mcp'],
    text: (
      <>
        And with <b>MCP</b>, an AI agent can use those same tools to investigate for them. Every box on this map is a
        course: pick one.
      </>
    ),
  },
];

const ROLE: Record<TopicSlug, string> = {
  networking: 'carries the request',
  kubernetes: 'runs many copies',
  docker: 'packages the app',
  linux: 'runs the process',
  postgres: 'keeps the data',
  terraform: 'builds it all from code',
  opentelemetry: 'records traces',
  prometheus: 'counts metrics',
  observability: 'asks why',
  sre: 'keeps it reliable',
  mcp: 'lets AI use tools',
};

const MAIN_COLS =
  'lg:grid-cols-[minmax(0,0.85fr)_36px_minmax(0,1.1fr)_36px_minmax(0,2.55fr)_36px_minmax(0,1fr)]';

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function Head({ slug, on }: { slug: TopicSlug; on: boolean }) {
  const s = SITES[slug];
  return (
    <span className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
      <span
        className={[
          'grid size-7 shrink-0 place-items-center rounded-[9px] transition-all duration-300 sm:size-8 sm:rounded-[10px]',
          on ? 'bg-accent text-on-accent shadow-[0_6px_16px_-6px_var(--accent-glow)]' : 'bg-accent-soft text-accent-ink',
        ].join(' ')}
      >
        <SiteIcon name={s.icon} className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[14px] sm:tracking-[-0.01em]">{s.topic}</span>
        <span className="mt-0.5 block truncate text-[11.5px] leading-tight text-ink-3">{ROLE[slug]}</span>
      </span>
    </span>
  );
}

const ring = 'border-accent-line shadow-[0_0_0_4px_var(--accent-soft)]';

/** A whole box that links to its course. */
function Station({
  slug,
  on,
  token,
  children,
  className = '',
}: {
  slug: TopicSlug;
  on: boolean;
  token?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const s = SITES[slug];
  return (
    <Link
      to={{ site: slug }}
      style={accentStyle(s)}
      aria-label={`${s.topic}: open the course`}
      className={[
        'accent-scope group relative flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-surface p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-accent-line hover:shadow-md sm:p-3',
        on ? ring : 'border-line shadow-xs',
        className,
      ].join(' ')}
    >
      <span className="flex items-start justify-between gap-2">
        <Head slug={slug} on={on} />
        <ArrowUpRight className="mt-0.5 hidden size-3.5 shrink-0 text-ink-4 opacity-0 transition group-hover:opacity-100 sm:block" />
      </span>
      {children}
      {token}
    </Link>
  );
}

/** A box that contains other boxes. Only its header is a link (links can't nest). */
function Frame({
  slug,
  on,
  token,
  children,
  className = '',
}: {
  slug: TopicSlug;
  on: boolean;
  token?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const s = SITES[slug];
  return (
    <div
      style={accentStyle(s)}
      className={[
        'accent-scope relative min-w-0 rounded-2xl border p-2 transition duration-300',
        on ? `${ring} bg-accent-soft` : 'border-line bg-surface shadow-xs',
        className,
      ].join(' ')}
    >
      <Link
        to={{ site: slug }}
        aria-label={`${s.topic}: open the course`}
        className="group flex items-center justify-between gap-2 rounded-xl p-1 transition hover:bg-accent-soft"
      >
        <Head slug={slug} on={on} />
        <ArrowUpRight className="size-3.5 shrink-0 text-ink-4 opacity-0 transition group-hover:opacity-100" />
      </Link>
      {token}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Connector({ state }: { state: 'idle' | 'fwd' | 'back' }) {
  const moving = state !== 'idle';
  const tone = moving ? 'text-ink-2' : 'text-line-3';
  return (
    <div aria-hidden="true" className="flex items-center justify-center">
      {/* vertical, on small screens */}
      <div className={`flex h-8 flex-col items-center lg:hidden ${tone}`}>
        {state === 'back' && <ArrowHead dir="up" />}
        <div className={`w-[2px] flex-1 ${state === 'fwd' ? 'flow-y' : state === 'back' ? 'flow-y-rev' : 'dash-y'}`} />
        {state !== 'back' && <ArrowHead dir="down" />}
      </div>
      {/* horizontal, on large screens */}
      <div className={`hidden w-full items-center lg:flex ${tone}`}>
        {state === 'back' && <ArrowHead dir="left" />}
        <div className={`h-[2px] flex-1 ${state === 'fwd' ? 'flow-x' : state === 'back' ? 'flow-x-rev' : 'dash-x'}`} />
        {state !== 'back' && <ArrowHead dir="right" />}
      </div>
    </div>
  );
}

function Ghost({ label }: { label: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center rounded-xl border border-dashed border-line-2 px-2 py-2 text-center font-mono text-[10.5px] leading-tight text-ink-4">
      {label}
    </div>
  );
}

/* Small pictures inside the boxes. Each is one line tall. */

function MiniTrace({ on }: { on: boolean }) {
  const bars = [
    [0, 100],
    [8, 58],
    [22, 30],
    [56, 34],
  ];
  return (
    <span className="grid gap-[3px]" aria-hidden="true">
      {bars.map(([l, w], i) => (
        <span key={i} className="relative block h-[4px] rounded-full bg-surface-3">
          <motion.span
            className="absolute inset-y-0 rounded-full bg-accent"
            style={{ left: `${l}%` }}
            initial={false}
            animate={{ width: on ? `${w}%` : `${w * 0.35}%`, opacity: on ? 1 : 0.45 }}
            transition={{ duration: 0.5, delay: on ? i * 0.08 : 0 }}
          />
        </span>
      ))}
    </span>
  );
}

function MiniSpark({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 120 22" className="h-[22px] w-full text-accent" aria-hidden="true">
      <motion.path
        d="M1 17 L14 15 L26 16 L38 11 L50 13 L62 8 L74 10 L86 5 L98 7 L110 3 L119 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ pathLength: on ? 1 : 0.55, opacity: on ? 1 : 0.5 }}
        transition={{ duration: 0.8 }}
      />
    </svg>
  );
}

function MiniLine({ children, on }: { children: React.ReactNode; on: boolean }) {
  return (
    <span
      className={`block truncate rounded-lg px-2 py-1 font-mono text-[10.5px] transition-colors duration-300 ${
        on ? 'bg-accent-soft text-accent-ink' : 'bg-surface-2 text-ink-3'
      }`}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* The map                                                             */
/* ------------------------------------------------------------------ */

function Map({ step }: { step: number }) {
  const cur = STEPS[step];
  const on = (p: Part) => cur.on.includes(p);
  const tok = (p: Part) =>
    cur.token?.at === p ? (
      <Token layoutId="hub-request" tone={cur.token.tone ?? 'accent'} className="absolute -top-2.5 right-3 z-10">
        {cur.token.label}
      </Token>
    ) : null;
  const conn = (forwardAt: number): 'idle' | 'fwd' | 'back' => (step === forwardAt ? 'fwd' : step === 6 ? 'back' : 'idle');
  const saved = step >= 5;
  const signals = step === 8;

  return (
    <div className="mx-auto flex max-w-[1080px] flex-col">
      {/* Terraform builds everything after your browser (on phones it sits below the path) */}
      <div className={`order-2 mt-3 grid lg:order-none lg:mt-0 ${MAIN_COLS}`}>
        <div style={accentStyle(SITES.terraform)} className="accent-scope lg:col-start-3 lg:col-end-8">
          <Station slug="terraform" on={on('terraform')} className="!flex-row !items-center">
            <span className="ml-auto hidden font-mono text-[11px] text-ink-3 sm:block">network · cluster · database</span>
          </Station>
          <div
            aria-hidden="true"
            className={`mx-10 mb-2 hidden h-4 border-x-2 border-dashed transition-colors duration-300 lg:block ${
              on('terraform') ? 'border-accent-line' : 'border-line-2'
            }`}
          />
        </div>
      </div>

      {/* The request path */}
      <div className={`order-1 grid lg:order-none lg:items-center ${MAIN_COLS}`}>
        <div
          className={[
            'relative flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-surface p-3 transition duration-300',
            on('you') ? 'border-line-3 shadow-[0_0_0_4px_var(--line)]' : 'border-line shadow-xs',
          ].join(' ')}
        >
          <span className="flex items-center gap-2.5">
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-[10px] transition-colors duration-300 ${
                on('you') ? 'bg-ink text-paper' : 'bg-surface-2 text-ink-2'
              }`}
            >
              <MousePointerClick className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold leading-tight text-ink">You</span>
              <span className="mt-0.5 block truncate text-[11.5px] leading-tight text-ink-3">in a browser</span>
            </span>
          </span>
          <motion.span
            layout
            className={`flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold transition-colors duration-300 ${
              step === 6 ? 'bg-ok-soft text-ok' : step === 0 ? 'bg-ink text-paper' : 'bg-surface-2 text-ink-2'
            }`}
          >
            {step === 6 ? (
              <>
                <Check className="size-3.5" /> Order placed
              </>
            ) : (
              'Buy'
            )}
          </motion.span>
          {tok('you')}
        </div>

        <Connector state={conn(1)} />

        <Station slug="networking" on={on('networking')} token={tok('networking')}>
          <MiniLine on={on('networking')}>DNS → TCP → TLS → HTTP</MiniLine>
        </Station>

        <Connector state={conn(2)} />

        <Frame slug="kubernetes" on={on('kubernetes')} token={tok('kubernetes')}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Frame slug="docker" on={on('docker')} token={tok('docker')} className="flex-1">
              <Frame slug="linux" on={on('linux')} token={tok('linux')}>
                <MiniLine on={on('linux')}>PID 1 · node server.js</MiniLine>
              </Frame>
            </Frame>
            <div className="flex gap-2 sm:w-[76px] sm:flex-col">
              <Ghost label="copy 2" />
              <Ghost label="copy 3" />
            </div>
          </div>
        </Frame>

        <Connector state={conn(5)} />

        <Station slug="postgres" on={on('postgres')} token={tok('postgres')}>
          <span className="grid gap-1">
            <MiniLine on={false}>order #1041 · paid</MiniLine>
            <motion.span
              initial={false}
              animate={{ opacity: saved ? 1 : 0.35 }}
              className="block"
            >
              <MiniLine on={on('postgres')}>{saved ? 'order #1042 · paid' : 'order #1042 · …'}</MiniLine>
            </motion.span>
          </span>
        </Station>
      </div>

      {/* Everything reports what it's doing */}
      <div aria-hidden="true" className="order-3 my-5 flex items-center gap-3 lg:order-none">
        <div className={`h-[2px] flex-1 ${signals ? 'flow-x text-ink-3' : 'dash-x text-line-2'}`} />
        <span
          className={`rounded-full border px-2.5 py-1 font-mono text-[10.5px] transition-colors duration-300 ${
            signals ? 'border-line-3 bg-surface text-ink-2' : 'border-line text-ink-4'
          }`}
        >
          every part reports what it’s doing ↓
        </span>
        <div className={`h-[2px] flex-1 ${signals ? 'flow-x-rev text-ink-3' : 'dash-x text-line-2'}`} />
      </div>

      <div className="order-4 grid grid-cols-2 gap-2.5 lg:order-none lg:grid-cols-5">
        <Station slug="opentelemetry" on={on('opentelemetry')}>
          <MiniTrace on={on('opentelemetry')} />
        </Station>
        <Station slug="prometheus" on={on('prometheus')}>
          <MiniSpark on={on('prometheus')} />
        </Station>
        <Station slug="observability" on={on('observability')}>
          <MiniLine on={on('observability')}>why is it slow?</MiniLine>
        </Station>
        <Station slug="sre" on={on('sre')}>
          <MiniLine on={on('sre')}>SLO 99.9%</MiniLine>
        </Station>
        <Station slug="mcp" on={on('mcp')} className="col-span-2 lg:col-span-1">
          <MiniLine on={on('mcp')}>agent → tools → answer</MiniLine>
        </Station>
      </div>
    </div>
  );
}

export function SystemMap() {
  return (
    <Figure title="What happens when you click “Buy”" steps={STEPS.map((s) => s.text)} autoplay loop>
      {(step) => <Map step={step} />}
    </Figure>
  );
}
