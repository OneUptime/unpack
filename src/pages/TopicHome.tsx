import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock, Plus } from 'lucide-react';
import { CATALOG, topicMinutes } from '../content/catalog';
import type { TopicModule } from '../content/module';
import { richParts } from '../content/richtext';
import type { FaqItem, GlossaryItem, Level } from '../content/types';
import { SITES, type SiteSlug, type TopicSlug } from '../data/sites';
import { CopyButton } from '../learn/code';
import { highlight } from '../learn/highlight';
import { accentStyle } from '../shell/accent';
import { OneUptimeLogo, SiteIcon } from '../shell/Brand';
import { Link } from '../shell/Link';
import { Motif } from '../shell/Motif';
import { oneUptimeHome, withUtm, type OneUptimePlacement } from '../shell/oneuptime';
import { useProgress } from '../utils/progress';

const LEVEL_DOT: Record<Level, string> = {
  Beginner: 'bg-ok',
  Intermediate: 'bg-warn',
  Advanced: 'bg-bad',
};

export function LevelChip({ level, className = '' }: { level: Level; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3 ${className}`}>
      <span className={`size-1.5 rounded-full ${LEVEL_DOT[level]}`} />
      {level}
    </span>
  );
}

/** Course-page text: `backticks` become code. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {richParts(text).map((p, i) =>
        p.code ? (
          <code key={i} className="ic">
            {p.text}
          </code>
        ) : (
          <React.Fragment key={i}>{p.text}</React.Fragment>
        ),
      )}
    </>
  );
}

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export function TopicHome({ slug, mod }: { slug: TopicSlug; mod: TopicModule }) {
  const site = SITES[slug];
  const meta = CATALOG[slug];
  const progress = useProgress(slug);
  const minutes = topicMinutes(slug);
  const doneCount = meta.lessons.filter((l) => progress.isDone(l.id)).length;
  const nextLesson = meta.lessons.find((l) => !progress.isDone(l.id)) ?? meta.lessons[0];
  const started = doneCount > 0;
  const finished = doneCount === meta.lessons.length;
  const Hero = mod.Hero;
  const Overview = mod.Overview;
  const hasLessons = Object.keys(mod.lessons).length > 0;
  const [first, ...rest] = meta.headline.split(',');

  return (
    <div>
      {/* ------------------------------------------------------------ */}
      {/* Hero                                                          */}
      {/* ------------------------------------------------------------ */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_75%_10%,var(--accent-soft),transparent_70%)]" />
        <div className="mx-auto grid max-w-[84rem] items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_1.08fr] lg:gap-16 lg:px-8 lg:pb-24 lg:pt-16">
          <div>
            <motion.div {...fadeUp} transition={{ duration: 0.5 }} className="kicker flex items-center gap-2.5 text-[14px] text-ink-3">
              <span className="grid size-6 place-items-center rounded-md bg-accent text-on-accent">
                <SiteIcon name={site.icon} className="size-3.5" />
              </span>
              Vol. {String(site.volume).padStart(2, '0')} · {site.shelf}
            </motion.div>
            <motion.h1
              {...fadeUp}
              transition={{ duration: 0.55, delay: 0.05 }}
              className="display mt-5 text-[clamp(3rem,7.2vw,5.9rem)] text-ink"
            >
              {first}
              <span className="text-ink-4">,</span>
              <br />
              <span className="text-accent">{rest.join(',').trim() || 'unpacked.'}</span>
            </motion.h1>
            <motion.p
              {...fadeUp}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="pretty mt-6 max-w-xl text-[17px] leading-[1.65] text-ink-3 sm:text-[20px] sm:leading-[1.6]"
            >
              {site.description}
            </motion.p>

            <motion.div
              {...fadeUp}
              transition={{ duration: 0.55, delay: 0.15 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <Link
                to={{ site: slug, lesson: nextLesson.id }}
                className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-ink pl-6 pr-5 text-[15px] font-semibold text-paper shadow-md transition hover:opacity-90 active:scale-[0.98]"
              >
                {finished ? 'Start again from lesson 1' : started ? `Continue: ${nextLesson.short}` : 'Start the first lesson'}
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#lessons"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-2 bg-surface px-5 text-[15px] font-medium text-ink-2 shadow-xs transition hover:border-line-3 hover:text-ink"
              >
                All {meta.lessons.length} lessons
                <ArrowDown className="size-4" />
              </a>
            </motion.div>

            <motion.div
              {...fadeUp}
              transition={{ duration: 0.55, delay: 0.2 }}
              className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-ink-3"
            >
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" /> About {minutes} minutes
              </span>
              <span>{meta.lessons.length} lessons</span>
              <span>Beginner → Advanced</span>
              <span>Free, no sign-up</span>
            </motion.div>

            {started && (
              <div className="mt-6 max-w-sm">
                <div className="mb-1.5 flex justify-between text-[12.5px] text-ink-3">
                  <span>{finished ? 'Course complete' : 'Your progress'}</span>
                  <span className="tabular font-mono">
                    {doneCount}/{meta.lessons.length}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(doneCount / meta.lessons.length) * 100}%` }} />
                </div>
              </div>
            )}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.2, 0.7, 0.2, 1] }}
            className="min-w-0"
          >
            <Hero />
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* The whole idea in 60 seconds                                  */}
      {/* ------------------------------------------------------------ */}
      {Overview && (
        <section className="mx-auto max-w-[68rem] px-4 pb-24 sm:px-6">
          <SectionHeading
            eyebrow="Start here"
            title="The whole idea in 60 seconds"
            sub="Press play. Each step adds exactly one new piece — by the end you will have the complete mental model."
          />
          <div className="mt-8">
            <Overview />
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ */}
      {/* What you'll learn                                             */}
      {/* ------------------------------------------------------------ */}
      {meta.outcomes && meta.outcomes.length > 0 && (
        <section className="mx-auto max-w-[68rem] px-4 pb-24 sm:px-6">
          <SectionHeading
            eyebrow="What you’ll learn"
            title="By the end, you’ll be able to…"
            sub={`No setup and no prior ${site.topic} experience needed. Bring curiosity; the figures do the rest.`}
          />
          <Outcomes items={meta.outcomes} />
        </section>
      )}

      {/* ------------------------------------------------------------ */}
      {/* Lessons                                                       */}
      {/* ------------------------------------------------------------ */}
      <section id="lessons" className="mx-auto max-w-[68rem] scroll-mt-24 px-4 pb-24 sm:px-6">
        <SectionHeading
          eyebrow="The course"
          title={`${meta.lessons.length} lessons, from first principles to production`}
          sub="Each lesson answers one question. Read for a few minutes, play with the figures, then check yourself."
        />
        <ol className="mt-10 grid gap-3">
          {meta.lessons.map((lesson, i) => {
            const done = progress.isDone(lesson.id);
            const available = !!mod.lessons[lesson.id];
            const upNext = started && !finished && lesson.id === nextLesson.id;
            return (
              <li key={lesson.id}>
                <Link
                  to={{ site: slug, lesson: lesson.id }}
                  className={`group relative flex items-start gap-4 overflow-hidden rounded-[22px] border bg-surface p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-accent-line hover:shadow-md sm:gap-6 sm:p-6 ${
                    upNext ? 'border-accent-line' : 'border-line'
                  }`}
                >
                  <span
                    className={`pointer-events-none absolute inset-y-0 left-0 w-1 origin-top bg-accent transition duration-300 group-hover:scale-y-100 ${
                      upNext ? 'scale-y-100' : 'scale-y-0'
                    }`}
                  />
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-2xl font-mono text-[14px] font-semibold tabular transition ${
                      done ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-2 group-hover:bg-accent-soft group-hover:text-accent-ink'
                    }`}
                  >
                    {done ? <Check className="size-5" /> : String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <LevelChip level={lesson.level} />
                      <span className="text-[12.5px] text-ink-3">{lesson.minutes} min</span>
                      {upNext && (
                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-ink">Up next</span>
                      )}
                      {!available && !hasLessons && (
                        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-3">Being written</span>
                      )}
                    </span>
                    <span className="mt-1.5 block text-[19px] font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[21px]">
                      {lesson.title}
                    </span>
                    <span className="pretty mt-1.5 block text-[15px] leading-relaxed text-ink-3">{lesson.summary}</span>
                  </span>
                  <ArrowRight className="mt-3 hidden size-5 shrink-0 text-ink-4 transition group-hover:translate-x-1 group-hover:text-accent sm:block" />
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Key terms                                                     */}
      {/* ------------------------------------------------------------ */}
      {meta.glossary && meta.glossary.length > 0 && (
        <section id="key-terms" className="mx-auto max-w-[68rem] scroll-mt-24 px-4 pb-24 sm:px-6">
          <SectionHeading
            eyebrow="Key terms"
            title="The words you’ll meet, in plain English"
            sub="Skim it now, or come back whenever a word stops making sense. Each one links to the lesson that shows it best."
          />
          <Glossary slug={slug} items={meta.glossary} />
        </section>
      )}

      {/* ------------------------------------------------------------ */}
      {/* Cheat sheet                                                   */}
      {/* ------------------------------------------------------------ */}
      {meta.cheatsheet && (
        <section id="cheat-sheet" className="mx-auto max-w-[68rem] scroll-mt-24 px-4 pb-24 sm:px-6">
          <SectionHeading eyebrow="Cheat sheet" title={meta.cheatsheet.title} sub="Copy, paste, and know exactly what each one does." />
          <div className="mt-8 overflow-hidden rounded-[22px] border border-line bg-surface shadow-sm">
            {meta.cheatsheet.items.map((item, i) => (
              <div
                key={i}
                className="group grid gap-1 border-b border-line px-5 py-3.5 last:border-0 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] md:items-center md:gap-6"
              >
                <code
                  className="ltr min-w-0 break-words font-mono text-[13px] text-ink"
                  dangerouslySetInnerHTML={{ __html: highlight(item.cmd, guessLang(item.cmd, slug)) }}
                />
                <span className="text-[14px] leading-snug text-ink-3">{item.does}</span>
                <CopyButton text={item.cmd} className="-ml-2 w-fit opacity-60 transition group-hover:opacity-100 md:ml-0" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ */}
      {/* FAQ                                                           */}
      {/* ------------------------------------------------------------ */}
      {meta.faq && meta.faq.length > 0 && (
        <section id="faq" className="mx-auto max-w-[68rem] scroll-mt-24 px-4 pb-24 sm:px-6">
          <SectionHeading eyebrow="Questions" title="Frequently asked" sub={`Short, honest answers to what people ask most about ${site.topic}.`} />
          <Faq items={meta.faq} />
        </section>
      )}

      {/* ------------------------------------------------------------ */}
      {/* Next topics + OneUptime                                       */}
      {/* ------------------------------------------------------------ */}
      <section className="mx-auto max-w-[68rem] px-4 sm:px-6">
        <SectionHeading eyebrow="Keep going" title="Where to next" />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {(meta.next ?? []).map((n) => (
            <TopicCard key={n} slug={n} />
          ))}
        </div>
        <OneUptimeBand slug={slug} />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Course-page sections                                                */
/* ------------------------------------------------------------------ */

function Outcomes({ items }: { items: string[] }) {
  return (
    <ul className="mt-10 grid overflow-hidden rounded-[22px] border border-line bg-surface shadow-sm sm:grid-cols-2">
      {items.map((item, i) => (
        <li
          key={i}
          className="flex gap-4 border-line p-5 sm:p-6 [&:not(:first-child)]:border-t sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(even)]:border-l"
        >
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
            <Check className="size-4" strokeWidth={2.5} />
          </span>
          <span className="rich pretty text-[16px] leading-[1.6] text-ink-2">
            <Rich text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Glossary({ slug, items }: { slug: TopicSlug; items: GlossaryItem[] }) {
  const lessons = CATALOG[slug].lessons;
  return (
    <dl className="mt-10 overflow-hidden rounded-[22px] border border-line bg-surface shadow-sm">
      {items.map((item) => {
        const index = item.lesson ? lessons.findIndex((l) => l.id === item.lesson) : -1;
        const lesson = index >= 0 ? lessons[index] : undefined;
        return (
          <div
            key={item.term}
            className="grid gap-x-8 gap-y-1.5 border-b border-line px-5 py-4 last:border-0 sm:px-6 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] md:items-baseline"
          >
            <dt className="text-[16px] font-semibold tracking-[-0.01em] text-ink">{item.term}</dt>
            <dd className="rich pretty text-[15px] leading-[1.6] text-ink-2">
              <Rich text={item.def} />
            </dd>
            {lesson && (
              <dd>
                <Link
                  to={{ site: slug, lesson: lesson.id }}
                  className="group inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium text-accent-ink"
                >
                  <span className="font-mono text-[11px] text-ink-4">{String(index + 1).padStart(2, '0')}</span>
                  {lesson.short}
                  <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </Link>
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

function Faq({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mt-10 overflow-hidden rounded-[22px] border border-line bg-surface shadow-sm">
      {items.map((item, i) => {
        const isOpen = open === i;
        const id = `faq-${i}`;
        return (
          <div key={i} className="border-b border-line last:border-0">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center gap-4 px-5 py-5 text-left transition hover:bg-surface-2/50 sm:px-6"
              >
                <span className="min-w-0 flex-1 text-[17px] font-semibold leading-snug tracking-[-0.015em] text-ink">{item.q}</span>
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full border transition ${
                    isOpen ? 'border-transparent bg-accent text-on-accent' : 'border-line-2 text-ink-2'
                  }`}
                >
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: 0.2 }} className="grid place-items-center">
                    <Plus className="size-4" />
                  </motion.span>
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={id}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <p className="rich pretty max-w-3xl px-5 pb-6 text-[16px] leading-[1.7] text-ink-2 sm:px-6">
                    <Rich text={item.a} />
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

function guessLang(cmd: string, slug: TopicSlug): string {
  if (slug === 'prometheus') return 'promql';
  if (slug === 'postgres') return cmd.startsWith('\\') ? 'text' : 'sql';
  if (cmd.trim().startsWith('{')) return 'json';
  if (/^(SLI|error|99|burn|page|serial|redundant|Mitigate|Latency|RED|USE|p50|series|trace_id|Alert|Every)/.test(cmd)) return 'text';
  if (/^[A-Za-z-]+: /.test(cmd)) return 'text';
  return 'bash';
}

export function SectionHeading({ eyebrow, title, sub }: { eyebrow: string; title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      <div className="kicker text-[14px] text-accent-ink">{eyebrow}</div>
      <h2 className="headline mt-3 text-[clamp(1.9rem,1.3rem+2vw,2.8rem)] text-ink">{title}</h2>
      {sub && <p className="pretty mt-3 text-[17px] leading-relaxed text-ink-3">{sub}</p>}
    </div>
  );
}

export function TopicCard({ slug }: { slug: TopicSlug }) {
  const s = SITES[slug];
  const meta = CATALOG[slug];
  return (
    <Link
      to={{ site: slug }}
      style={accentStyle(s)}
      className="accent-scope group relative flex items-center gap-5 overflow-hidden rounded-[22px] border border-line bg-surface p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="grid h-24 w-32 shrink-0 place-items-center rounded-2xl bg-accent-soft">
        <Motif slug={slug} className="w-28" />
      </div>
      <div className="min-w-0">
        <div className="font-mono text-[11px] text-ink-4">Vol. {String(s.volume).padStart(2, '0')}</div>
        <div className="mt-0.5 text-[19px] font-semibold tracking-[-0.02em] text-ink">{s.topic}</div>
        <div className="mt-1 line-clamp-2 text-[14px] leading-snug text-ink-3">{s.tagline}</div>
        <div className="mt-2 text-[12.5px] text-ink-4">{meta.lessons.length} lessons</div>
      </div>
      <ArrowUpRight className="absolute right-5 top-5 size-4 text-ink-4 transition group-hover:text-accent" />
    </Link>
  );
}

export function OneUptimeBand({ slug, placement = 'cta' }: { slug: SiteSlug; placement?: OneUptimePlacement }) {
  const cta = SITES[slug].oneUptimeCta;
  return (
    <div className="relative mt-16 overflow-hidden rounded-[28px] border border-line bg-surface p-7 shadow-md sm:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#7ed957]/15 blur-3xl" />
      <div className="relative grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
        <div>
          <a
            href={oneUptimeHome(slug, placement)}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2.5 text-[12.5px] text-ink-3 transition hover:text-ink"
          >
            <span>Unpack is made by</span>
            <OneUptimeLogo className="h-5 w-auto" />
          </a>
          <h3 className="headline mt-4 text-[clamp(1.5rem,1.1rem+1.4vw,2.1rem)] text-ink">{cta.headline}</h3>
          <p className="pretty mt-3 text-[16px] leading-relaxed text-ink-3">{cta.body}</p>
        </div>
        <div className="flex flex-wrap gap-3 md:justify-end">
          <a
            href={withUtm(cta.primaryHref, slug, placement)}
            target="_blank"
            rel="noopener"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-paper shadow-md transition hover:opacity-90"
          >
            {cta.primaryLabel}
            <ArrowUpRight className="size-4" />
          </a>
          <a
            href={withUtm(cta.secondaryHref, slug, placement)}
            target="_blank"
            rel="noopener"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line-2 bg-surface px-5 text-[14px] font-medium text-ink-2 transition hover:text-ink"
          >
            {cta.secondaryLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
