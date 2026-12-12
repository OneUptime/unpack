import React, { Suspense, use, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Clock, PartyPopper } from 'lucide-react';
import { CATALOG } from '../content/catalog';
import type { TopicModule } from '../content/module';
import type { LessonMeta } from '../content/types';
import { SITES, type TopicSlug } from '../data/sites';
import { Link } from '../shell/Link';
import { collectHeadings, goToHeading, setLessonNav, type LessonHeading } from '../utils/lessonNav';
import { useProgress } from '../utils/progress';
import { loadLesson, prefetchLesson } from './loaders';
import { LevelChip, OneUptimeBand } from './TopicHome';

/** Below the sticky header: a section counts as "being read" once its heading passes this line. */
const READING_LINE = 128;

/** Track the section being read and whether the title has scrolled away, and share both with the header. */
function useLessonNavSync(slug: TopicSlug, lessonId: string, headings: LessonHeading[], titleRef: React.RefObject<HTMLElement | null>) {
  const [active, setActive] = useState<string | null>(null);
  const [pastTitle, setPastTitle] = useState(false);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const title = titleRef.current;
      setPastTitle(title ? title.getBoundingClientRect().bottom < 64 : false);
      // A section is being read once its heading is in the top third of the screen.
      const line = Math.max(READING_LINE, window.innerHeight * 0.32);
      let current: string | null = null;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= line) current = h.id;
        else break;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [headings, titleRef]);

  useEffect(() => {
    setLessonNav({ slug, lessonId, headings, active, pastTitle });
  }, [slug, lessonId, headings, active, pastTitle]);

  useEffect(() => () => setLessonNav(null), []);
}

export function LessonPage({ slug, mod, lesson }: { slug: TopicSlug; mod: TopicModule; lesson: LessonMeta }) {
  const meta = CATALOG[slug];
  const site = SITES[slug];
  const index = meta.lessons.findIndex((l) => l.id === lesson.id);
  const prev = meta.lessons[index - 1];
  const next = meta.lessons[index + 1];
  const progress = useProgress(slug);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [headings, setHeadings] = useState<LessonHeading[]>([]);
  useLessonNavSync(slug, lesson.id, headings, titleRef);

  useEffect(() => {
    progress.markVisited(lesson.id);
    prefetchLesson(slug, mod, next?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  return (
    <div>
      <ReadingProgress />

      {/* Lesson header */}
      <header className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_50%_0%,var(--accent-soft),transparent_75%)]" />
        <div className="mx-auto max-w-[45rem] px-4 pb-6 pt-10 sm:px-6 sm:pt-14">
          <LessonSwitcher slug={slug} current={lesson} />
          <motion.h1
            ref={titleRef}
            key={lesson.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="headline mt-6 text-[clamp(2.3rem,1.5rem+3.4vw,3.75rem)] !leading-[1.04] text-ink"
          >
            {lesson.title}
          </motion.h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <LevelChip level={lesson.level} />
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3">
              <Clock className="size-3.5" />
              {lesson.minutes} min
            </span>
            {progress.isDone(lesson.id) && (
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent-ink">
                <Check className="size-3.5" /> Completed
              </span>
            )}
          </div>
          <div className="relative mt-8 overflow-hidden rounded-[20px] border border-accent-line bg-surface shadow-sm">
            <div className="p-5 sm:p-6">
              <div className="eyebrow text-accent-ink">The short answer</div>
              <p className="pretty mt-2 text-[18.5px] font-medium leading-[1.55] tracking-[-0.01em] text-ink sm:text-[19.5px]">
                {lesson.summary}
              </p>
            </div>
            {headings.length > 0 && <InThisLesson headings={headings} />}
          </div>
        </div>
      </header>

      {/* Lesson body */}
      <Suspense fallback={<LessonSkeleton />}>
        <LessonBody slug={slug} mod={mod} lesson={lesson} onHeadings={setHeadings} />
      </Suspense>

      <EndOfLesson
        slug={slug}
        lesson={lesson}
        next={next}
        prev={prev}
        onComplete={() => progress.markDone(lesson.id)}
        done={progress.isDone(lesson.id)}
        total={meta.lessons.length}
        doneCount={progress.done.length}
      />

      <div className="mx-auto max-w-[68rem] px-4 sm:px-6">
        <OneUptimeBand slug={site.slug as TopicSlug} placement="lesson-cta" />
      </div>
    </div>
  );
}

/** "In this lesson": the sections ahead, as jump links, under the short answer. */
function InThisLesson({ headings }: { headings: LessonHeading[] }) {
  return (
    <nav aria-label="In this lesson" className="border-t border-line bg-surface-2/50 px-5 py-4 sm:px-6">
      <div className="eyebrow text-ink-4">In this lesson</div>
      <ol className="mt-2.5 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {headings.map((h, i) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              onClick={(e) => {
                e.preventDefault();
                goToHeading(h.id);
              }}
              className="group flex items-baseline gap-2.5 text-[14px] leading-snug text-ink-2 transition hover:text-ink"
            >
              <span className="font-mono text-[11px] font-semibold text-accent-ink tabular">{String(i + 1).padStart(2, '0')}</span>
              <span className="underline decoration-transparent underline-offset-4 transition group-hover:decoration-line-3">{h.text}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function LessonBody({
  slug,
  mod,
  lesson,
  onHeadings,
}: {
  slug: TopicSlug;
  mod: TopicModule;
  lesson: LessonMeta;
  onHeadings: (headings: LessonHeading[]) => void;
}) {
  const Component = use(loadLesson(slug, mod, lesson.id));
  const ref = useRef<HTMLElement>(null);

  // Give every section heading an anchor, list them for the outline and the header,
  // and honour a #section in the address bar now that the sections exist.
  useLayoutEffect(() => {
    const found = collectHeadings(ref.current);
    onHeadings(found);
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash && found.some((h) => h.id === hash)) {
      requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: 'start' }));
    }
  }, [Component, onHeadings]);

  if (!Component) {
    return (
      <div className="mx-auto max-w-[45rem] px-4 py-16 sm:px-6">
        <div className="rounded-[22px] border border-dashed border-line-2 bg-surface p-8 text-center">
          <div className="text-[18px] font-semibold text-ink">This lesson is being written.</div>
          <p className="mt-2 text-[15px] text-ink-3">The figures and exercises are on their way. Check back soon.</p>
        </div>
      </div>
    );
  }
  return (
    <article ref={ref} className="lesson px-4 pb-8 pt-6 sm:px-6">
      <Component />
    </article>
  );
}

function LessonSkeleton() {
  return (
    <div className="mx-auto max-w-[45rem] space-y-4 px-4 py-10 sm:px-6">
      {[92, 100, 84, 96, 60].map((w, i) => (
        <div
          key={i}
          className="h-4 rounded-full bg-[linear-gradient(90deg,var(--surface-2),var(--surface-3),var(--surface-2))] bg-[length:200%_100%]"
          style={{ width: `${w}%`, animation: 'shimmer 1.4s linear infinite' }}
        />
      ))}
      <div className="!mt-10 h-80 rounded-[22px] bg-surface-2" />
    </div>
  );
}

function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 40, restDelta: 0.001 });
  return (
    <motion.div
      className="fixed inset-x-0 top-16 z-40 h-[2.5px] origin-left bg-accent"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}

function LessonSwitcher({ slug, current }: { slug: TopicSlug; current: LessonMeta }) {
  const meta = CATALOG[slug];
  const site = SITES[slug];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const progress = useProgress(slug);
  const index = meta.lessons.findIndex((l) => l.id === current.id);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative flex flex-wrap items-center gap-2 text-[13.5px]">
      <Link to={{ site: slug }} className="font-medium text-ink-3 transition hover:text-ink">
        {site.topic}
      </Link>
      <span className="text-ink-4">/</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border border-line-2 bg-surface px-3 py-1 font-medium text-ink-2 shadow-xs transition hover:text-ink"
      >
        Lesson {index + 1} of {meta.lessons.length}
        <ChevronDown className={`size-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-[calc(100%+8px)] z-30 w-[min(92vw,30rem)] overflow-hidden rounded-[20px] border border-line-2 bg-surface p-1.5 shadow-xl"
          >
            {meta.lessons.map((l, i) => {
              const isCurrent = l.id === current.id;
              const done = progress.isDone(l.id);
              return (
                <Link
                  key={l.id}
                  to={{ site: slug, lesson: l.id }}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-surface-2 ${isCurrent ? 'bg-surface-2' : ''}`}
                >
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold ${
                      done ? 'bg-accent text-on-accent' : isCurrent ? 'bg-ink text-paper' : 'bg-surface-2 text-ink-3'
                    }`}
                  >
                    {done ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-ink">{l.title}</span>
                    <span className="block text-[11.5px] text-ink-4">
                      {l.level} · {l.minutes} min
                    </span>
                  </span>
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EndOfLesson({
  slug,
  lesson,
  next,
  prev,
  onComplete,
  done,
  total,
  doneCount,
}: {
  slug: TopicSlug;
  lesson: LessonMeta;
  next?: LessonMeta;
  prev?: LessonMeta;
  onComplete: () => void;
  done: boolean;
  total: number;
  doneCount: number;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const site = SITES[slug];

  useEffect(() => {
    const el = sentinel.current;
    if (!el || done) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onComplete();
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [done, onComplete, lesson.id]);

  return (
    <section className="mx-auto max-w-[45rem] px-4 pt-10 sm:px-6">
      <div ref={sentinel} className="flex items-center gap-3 border-t border-line pt-8">
        <motion.span
          initial={false}
          animate={{ scale: done ? 1 : 0.9 }}
          className={`grid size-10 place-items-center rounded-full ${done ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-3'}`}
        >
          {done ? <PartyPopper className="size-5" /> : <Check className="size-5" />}
        </motion.span>
        <div>
          <div className="text-[15px] font-semibold text-ink">{done ? 'Lesson complete' : 'You reached the end'}</div>
          <div className="text-[13px] text-ink-3">
            {Math.max(doneCount, done ? 1 : 0)} of {total} {site.topic} lessons done
          </div>
        </div>
      </div>

      {next ? (
        <Link
          to={{ site: slug, lesson: next.id }}
          className="group mt-8 block overflow-hidden rounded-[24px] bg-ink p-6 text-paper shadow-lg transition hover:-translate-y-0.5 sm:p-8"
        >
          <div className="flex items-center justify-between font-mono text-[11.5px] uppercase tracking-[0.08em] opacity-60">
            <span>Next lesson</span>
            <span>
              {next.level} · {next.minutes} min
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-6">
            <div>
              <div className="text-[clamp(1.4rem,1rem+1.6vw,2rem)] font-semibold leading-tight tracking-[-0.025em]">
                {next.title}
              </div>
              <p className="pretty mt-2 max-w-xl text-[15px] leading-relaxed opacity-70">{next.summary}</p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition group-hover:translate-x-1">
              <ArrowRight className="size-5" />
            </span>
          </div>
        </Link>
      ) : (
        <Link
          to={{ site: slug }}
          className="group mt-8 block rounded-[24px] bg-ink p-6 text-paper shadow-lg transition hover:-translate-y-0.5 sm:p-8"
        >
          <div className="font-mono text-[11.5px] uppercase tracking-[0.08em] opacity-60">You finished the course</div>
          <div className="mt-3 text-[clamp(1.4rem,1rem+1.6vw,2rem)] font-semibold leading-tight tracking-[-0.025em]">
            That is all of {site.topic}. Pick your next topic →
          </div>
        </Link>
      )}

      {prev && (
        <Link
          to={{ site: slug, lesson: prev.id }}
          className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-ink-3 transition hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          Previous: {prev.title}
        </Link>
      )}
    </section>
  );
}
