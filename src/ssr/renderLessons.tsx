import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MotionConfig } from 'framer-motion';
import { CATALOG } from '../content/catalog';
import { TOPIC_SITES, type TopicSlug } from '../data/sites';
import { TOPIC_MODULES } from '../topics/registry';
import { StaticRenderContext } from '../utils/staticRender';

/**
 * Build-time only: render every lesson component to static HTML markup so
 * non-JS crawlers, LLMs, and fetchers can read the full lesson prose, code
 * blocks, step walkthroughs, deep-dives, quizzes, tables, and takeaways.
 */
export async function renderAllLessons(): Promise<Record<string, Record<string, string>>> {
  const out: Record<string, Record<string, string>> = {};
  for (const site of TOPIC_SITES) {
    const slug = site.slug as TopicSlug;
    const mod = (await TOPIC_MODULES[slug]()).default;
    out[slug] = {};
    for (const lesson of CATALOG[slug].lessons) {
      const loader = mod.lessons[lesson.id];
      if (!loader) {
        throw new Error(`Missing lesson module for ${slug}/${lesson.id}`);
      }
      const Lesson = (await loader()).default;
      out[slug][lesson.id] = renderToStaticMarkup(
        <StaticRenderContext.Provider value={true}>
          <MotionConfig reducedMotion="always">
            <Lesson />
          </MotionConfig>
        </StaticRenderContext.Provider>,
      );
    }
  }
  return out;
}
