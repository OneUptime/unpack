import React, { use, useEffect } from 'react';
import { CATALOG, getLesson } from '../content/catalog';
import { SITES, type TopicSlug } from '../data/sites';
import { Link } from '../shell/Link';
import { LessonPage } from './LessonPage';
import { loadTopic } from './loaders';
import { TopicHome } from './TopicHome';

export function TopicSite({ slug, lessonId }: { slug: TopicSlug; lessonId?: string }) {
  const mod = use(loadTopic(slug));
  const lesson = getLesson(slug, lessonId);
  const site = SITES[slug];

  useEffect(() => {
    const title = lesson ? `${lesson.title} — ${site.name}` : site.seoTitle;
    document.title = title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', lesson ? lesson.summary : site.seoDescription);
  }, [lesson, site]);

  if (lessonId && !lesson) return <NotFound slug={slug} />;
  if (lesson) return <LessonPage key={lesson.id} slug={slug} mod={mod} lesson={lesson} />;
  return <TopicHome slug={slug} mod={mod} />;
}

function NotFound({ slug }: { slug: TopicSlug }) {
  const first = CATALOG[slug].lessons[0];
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <div className="font-mono text-[13px] text-ink-4">404</div>
      <h1 className="headline mt-3 text-[40px] text-ink">This page got unpacked a little too far.</h1>
      <p className="mt-4 text-[17px] text-ink-3">There is no lesson at this address. Try the course page or start from the beginning.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to={{ site: slug }} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-paper">
          {SITES[slug].topic} course
        </Link>
        <Link
          to={{ site: slug, lesson: first.id }}
          className="inline-flex h-11 items-center rounded-full border border-line-2 bg-surface px-5 text-[14px] font-medium text-ink-2"
        >
          Lesson 1
        </Link>
      </div>
    </div>
  );
}
