import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Check, ChevronRight, Globe2, Lightbulb, MessageCirclePlus, Moon, Play, Smartphone, Unlock } from 'lucide-react';
import { CATALOG, TOTAL_LESSONS, topicMinutes } from '../content/catalog';
import { SITES, TOPIC_SITES, type TopicSlug } from '../data/sites';
import { OneUptimeBand, SectionHeading } from '../pages/TopicHome';
import { accentStyle } from '../shell/accent';
import { GitHubMark, SiteIcon } from '../shell/Brand';
import { Link } from '../shell/Link';
import { Motif } from '../shell/Motif';
import { useProgress } from '../utils/progress';
import { SystemMap } from './SystemMap';

const TOTAL_MINUTES = TOPIC_SITES.reduce((sum, s) => sum + topicMinutes(s.slug as TopicSlug), 0);

function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function HubHero() {
  return (
    <section className="relative">
      <div aria-hidden="true" className="hub-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px]" />
      <div className="mx-auto max-w-[84rem] px-4 pt-12 text-center sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <motion.div
          {...fadeUp}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/80 py-1.5 pl-2 pr-3.5 text-[13px] text-ink-2 shadow-xs backdrop-blur"
        >
          <span className="flex -space-x-1" aria-hidden="true">
            {TOPIC_SITES.slice(0, 6).map((s) => (
              <span key={s.slug} className="size-3.5 rounded-full ring-2 ring-surface" style={{ background: s.accent }} />
            ))}
          </span>
          <span>
            {TOPIC_SITES.length} free courses · {TOTAL_LESSONS} lessons
            <span className="hidden sm:inline"> · no sign-up</span>
          </span>
        </motion.div>

        <motion.h1
          {...fadeUp}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="display mx-auto mt-7 max-w-5xl text-[clamp(3.25rem,8.4vw,7.25rem)] text-ink"
        >
          Software, <span className="spectrum-text">unpacked.</span>
        </motion.h1>

        <motion.p
          {...fadeUp}
          transition={{ duration: 0.6, delay: 0.12 }}
          className="pretty mx-auto mt-6 max-w-2xl text-[19px] leading-[1.6] text-ink-2 sm:text-[21px]"
        >
          Free, visual guides to the systems behind every app, from the Linux kernel to AI agents. Every idea is a picture
          you can play with, explained in plain words.
        </motion.p>

        <motion.div {...fadeUp} transition={{ duration: 0.6, delay: 0.18 }} className="mt-9 flex flex-wrap justify-center gap-3">
          <a
            href="#library"
            className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-ink pl-6 pr-5 text-[15px] font-semibold text-paper shadow-md transition hover:opacity-90 active:scale-[0.98]"
          >
            Browse the courses
            <ArrowDown className="size-4 transition group-hover:translate-y-0.5" />
          </a>
          <Link
            to={{ site: 'linux' }}
            className="inline-flex h-12 items-center gap-2 rounded-full border border-line-2 bg-surface px-5 text-[15px] font-medium text-ink-2 shadow-xs transition hover:border-line-3 hover:text-ink"
          >
            Start from the very beginning
            <ArrowRight className="size-4" />
          </Link>
        </motion.div>
      </div>

      <motion.div
        id="map"
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
        className="mx-auto mt-14 max-w-[76rem] scroll-mt-24 px-3 sm:mt-16 sm:px-6 lg:px-8"
      >
        <SystemMap />
        <p className="mt-4 text-center text-[13.5px] text-ink-3">
          Every box is a course. Click one to open it, or press play to follow the click.
        </p>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The library                                                         */
/* ------------------------------------------------------------------ */

function Cover({ slug }: { slug: TopicSlug }) {
  const s = SITES[slug];
  const meta = CATALOG[slug];
  const progress = useProgress(slug);
  const done = meta.lessons.filter((l) => progress.isDone(l.id)).length;

  return (
    <Link
      to={{ site: slug }}
      style={accentStyle(s)}
      className="accent-scope group relative flex flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:border-accent-line hover:shadow-lg"
    >
      <div className="relative h-40 overflow-hidden bg-accent-soft">
        <div className="bg-grid absolute inset-0 opacity-70" />
        <Motif slug={slug} className="absolute left-1/2 top-[54%] w-[72%] max-w-[260px] -translate-x-1/2 -translate-y-1/2" />
        <span className="absolute left-4 top-3.5 font-mono text-[11px] font-medium text-accent-ink">
          Vol. {String(s.volume).padStart(2, '0')}
        </span>
        <span className="absolute right-4 top-3.5 font-mono text-[11px] text-accent-ink/80">{s.shelf}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-accent text-on-accent">
            <SiteIcon name={s.icon} className="size-3.5" />
          </span>
          <h3 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">{s.topic}</h3>
        </div>
        <p className="pretty mt-2 text-[15px] leading-snug text-ink-3">{s.tagline}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-[12.5px] text-ink-4">
          <span>
            {meta.lessons.length} lessons · {duration(topicMinutes(slug))}
          </span>
          <span className="truncate font-mono text-[11px]">{s.domain}</span>
        </div>
        {done > 0 && (
          <div className="mt-3">
            <div className="h-1 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(done / meta.lessons.length) * 100}%` }} />
            </div>
            <div className="mt-1.5 text-[11.5px] text-ink-3">
              {done === meta.lessons.length ? 'Completed' : `${done} of ${meta.lessons.length} done`}
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

function SuggestCard() {
  return (
    <a
      href="https://github.com/OneUptime/unpack/issues/new?title=Topic%20request%3A%20"
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col items-start justify-between rounded-[24px] border border-dashed border-line-3 p-6 transition hover:border-ink-3 hover:bg-surface"
    >
      <span className="grid size-11 place-items-center rounded-2xl bg-surface-2 text-ink-2 transition group-hover:bg-ink group-hover:text-paper">
        <MessageCirclePlus className="size-5" />
      </span>
      <span>
        <span className="mt-6 block text-[22px] font-semibold tracking-[-0.025em] text-ink">What should we unpack next?</span>
        <span className="mt-2 block text-[15px] leading-snug text-ink-3">
          Tell us the topic you wish someone had explained properly.
        </span>
        <span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
          <GitHubMark className="size-4" /> Suggest a topic
          <ChevronRight className="size-4 transition group-hover:translate-x-0.5" />
        </span>
      </span>
    </a>
  );
}

function Library() {
  return (
    <section id="library" className="mx-auto max-w-[76rem] scroll-mt-20 px-4 pt-28 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="The library"
        title={`${TOPIC_SITES.length} courses. Start anywhere.`}
        sub={`${TOTAL_LESSONS} lessons and about ${Math.round(TOTAL_MINUTES / 60)} hours of reading and playing. Each course stands on its own, and each lesson answers one question.`}
      />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOPIC_SITES.map((s) => (
          <Cover key={s.slug} slug={s.slug as TopicSlug} />
        ))}
        <SuggestCard />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Paths                                                               */
/* ------------------------------------------------------------------ */

const PATHS: { title: string; body: string; topics: TopicSlug[] }[] = [
  {
    title: 'Ship your first app',
    body: 'From one process on one machine to many copies in a cluster.',
    topics: ['linux', 'networking', 'docker', 'kubernetes'],
  },
  {
    title: 'Run it in production',
    body: 'Build infrastructure from code, keep the data safe, and decide how reliable is reliable enough.',
    topics: ['terraform', 'postgres', 'sre'],
  },
  {
    title: 'See inside your systems',
    body: 'Traces, metrics and logs, and the questions they let you answer when something breaks.',
    topics: ['opentelemetry', 'prometheus', 'observability'],
  },
];

function PathCard({ path, index }: { path: (typeof PATHS)[number]; index: number }) {
  const minutes = path.topics.reduce((sum, t) => sum + topicMinutes(t), 0);
  const first = path.topics[0];
  return (
    <div className="flex flex-col rounded-[24px] border border-line bg-surface p-6 shadow-sm">
      <div className="font-mono text-[11px] text-ink-4">Path {index + 1}</div>
      <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-ink">{path.title}</h3>
      <p className="pretty mt-2 text-[15px] leading-snug text-ink-3">{path.body}</p>

      <ol className="mt-6 grid gap-1">
        {path.topics.map((t) => {
          const s = SITES[t];
          return (
            <li key={t} style={accentStyle(s)} className="accent-scope relative">
              <Link to={{ site: t }} className="group flex items-center gap-3 rounded-xl p-1 transition hover:bg-accent-soft">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-on-accent">
                  <SiteIcon name={s.icon} className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-[15px] font-medium text-ink-2 group-hover:text-ink">{s.topic}</span>
                <span className="text-[12px] text-ink-4">{CATALOG[t].lessons.length} lessons</span>
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <span className="text-[13px] text-ink-3">{duration(minutes)}</span>
        <Link
          to={{ site: first, lesson: CATALOG[first].lessons[0].id }}
          className="group inline-flex h-10 items-center gap-1.5 rounded-full bg-ink pl-4 pr-3.5 text-[13.5px] font-semibold text-paper transition hover:opacity-90"
        >
          Start
          <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

function Paths() {
  return (
    <section className="mx-auto max-w-[76rem] px-4 pt-28 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Not sure where to start?"
        title="Pick a goal, follow a path"
        sub="Each path strings a few courses together in an order that builds, one idea at a time."
      />
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {PATHS.map((p, i) => (
          <PathCard key={p.title} path={p} index={i} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it teaches                                                      */
/* ------------------------------------------------------------------ */

function WatchMock() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 shadow-xs">
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-surface-3">
            {i < 2 && <span className="absolute inset-0 rounded-full bg-ink" />}
            {i === 2 && (
              <motion.span
                className="absolute inset-y-0 left-0 rounded-full bg-ink"
                animate={{ width: ['0%', '100%'] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              />
            )}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink font-mono text-[11px] font-semibold text-paper">3</span>
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">Each step adds exactly one idea.</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-paper">
          <Play className="ml-0.5 size-3" fill="currentColor" />
        </span>
      </div>
    </div>
  );
}

function PlayMock() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 shadow-xs">
      <div className="flex justify-between text-[11.5px] text-ink-3">
        <span>Memory limit</span>
        <span className="font-mono text-ink-2">512 MB</span>
      </div>
      <div className="relative mt-2.5 h-1.5 rounded-full bg-surface-3">
        <motion.span
          className="absolute inset-y-0 left-0 rounded-full bg-ink"
          animate={{ width: ['30%', '78%', '30%'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-surface shadow-sm"
          animate={{ left: ['30%', '78%', '30%'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      <div className="mt-3 flex gap-1">
        {Array.from({ length: 10 }).map((_, i) => (
          <motion.span
            key={i}
            className="h-4 flex-1 rounded-[4px] bg-ink"
            animate={{ opacity: [i < 3 ? 0.85 : 0.12, i < 8 ? 0.85 : 0.12, i < 3 ? 0.85 : 0.12] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </div>
  );
}

function CheckMock() {
  return (
    <div className="grid gap-1.5 rounded-2xl border border-line bg-surface p-3 shadow-xs">
      <div className="text-[12.5px] font-medium text-ink-2">What stops a container using all the memory?</div>
      <div className="rounded-lg border border-line px-2.5 py-1.5 text-[12px] text-ink-3">Namespaces</div>
      <div className="flex items-center justify-between rounded-lg border border-ok/40 bg-ok-soft px-2.5 py-1.5 text-[12px] font-medium text-ink">
        cgroups
        <Check className="size-3.5 text-ok" />
      </div>
    </div>
  );
}

const METHOD = [
  {
    title: 'Watch it happen',
    body: 'Every idea starts as a short animation. Press play, or step through it at your own pace.',
    mock: <WatchMock />,
  },
  {
    title: 'Play with it',
    body: 'Drag a slider, flip a switch, run a command. See what changes and what breaks.',
    mock: <PlayMock />,
  },
  {
    title: 'Check yourself',
    body: 'Each lesson ends with one question and three things worth remembering.',
    mock: <CheckMock />,
  },
];

const PROMISES = [
  { icon: Lightbulb, text: 'Plain words, every term explained' },
  { icon: Unlock, text: 'Free. No sign-up, no paywall' },
  { icon: Smartphone, text: 'Works on your phone' },
  { icon: Moon, text: 'Light and dark' },
  { icon: Globe2, text: 'Open source, Apache 2.0' },
];

function Method() {
  return (
    <section className="mx-auto max-w-[76rem] px-4 pt-28 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="How it teaches"
        title="See it, change it, keep it"
        sub="Reading about software is like reading about swimming. Every lesson here is built around pictures that move and things you can touch."
      />
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {METHOD.map((m, i) => (
          <div key={m.title} className="flex flex-col rounded-[24px] border border-line bg-stage p-5">
            <div className="flex min-h-[132px] flex-col justify-center">{m.mock}</div>
            <div className="mt-6 flex items-baseline gap-2.5">
              <span className="font-mono text-[12px] text-ink-4">0{i + 1}</span>
              <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{m.title}</h3>
            </div>
            <p className="pretty mt-2 text-[15px] leading-relaxed text-ink-3">{m.body}</p>
          </div>
        ))}
      </div>
      <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-3 text-[14px] text-ink-2">
        {PROMISES.map(({ icon: Icon, text }) => (
          <li key={text} className="inline-flex items-center gap-2">
            <Icon className="size-4 text-ink-3" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function HubPage() {
  return (
    <div>
      <HubHero />
      <Library />
      <Paths />
      <Method />
      <section className="mx-auto max-w-[76rem] px-4 pt-12 sm:px-6 lg:px-8">
        <OneUptimeBand slug="hub" />
      </section>
    </div>
  );
}
