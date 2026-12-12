import React from 'react';
import { MotionConfig } from 'framer-motion';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import { CATALOG } from '../src/content/catalog';
import type { TopicModule } from '../src/content/module';
import { TOPIC_SITES, type TopicSlug } from '../src/data/sites';
import HubPage from '../src/hub/HubPage';
import { TopicHome } from '../src/pages/TopicHome';
import { TOPIC_MODULES } from '../src/topics/registry';
import { ThemeProvider } from '../src/utils/theme';

function renderUi(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <MotionConfig reducedMotion="always">{ui}</MotionConfig>
    </ThemeProvider>,
  );
}

const modules = {} as Record<TopicSlug, TopicModule>;

beforeAll(async () => {
  for (const site of TOPIC_SITES) {
    modules[site.slug as TopicSlug] = (await TOPIC_MODULES[site.slug as TopicSlug]()).default;
  }
});

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove('dark');
  window.history.replaceState({}, '', '/');
});

afterEach(() => cleanup());

describe('Hub', () => {
  it('renders the headline, the system map and every course', () => {
    renderUi(<HubPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Software, unpacked.');
    expect(screen.getByText('What happens when you click “Buy”')).toBeInTheDocument();
    for (const site of TOPIC_SITES) {
      expect(screen.getByRole('heading', { level: 3, name: site.topic })).toBeInTheDocument();
    }
  });

  it('steps through the system map', async () => {
    renderUi(<HubPage />);
    expect(screen.getByText(/Your browser turns that click into a request/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByLabelText('Next step')[0]);
    expect(await screen.findByText(/DNS finds the shop’s address/)).toBeInTheDocument();
  });
});

describe('Course homes', () => {
  for (const site of TOPIC_SITES) {
    const slug = site.slug as TopicSlug;
    it(`${slug}: renders the hero, overview and all ${CATALOG[slug].lessons.length} lessons`, () => {
      renderUi(<TopicHome slug={slug} mod={modules[slug]} />);
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      for (const lesson of CATALOG[slug].lessons) {
        expect(screen.getByText(lesson.title)).toBeInTheDocument();
      }
    });
  }
});

describe('Lessons', () => {
  it('every lesson in the catalog has a module, and every module is in the catalog', () => {
    for (const site of TOPIC_SITES) {
      const slug = site.slug as TopicSlug;
      const catalogIds = CATALOG[slug].lessons.map((l) => l.id).sort();
      const moduleIds = Object.keys(modules[slug].lessons).sort();
      expect(moduleIds, slug).toEqual(catalogIds);
    }
  });

  for (const site of TOPIC_SITES) {
    const slug = site.slug as TopicSlug;
    describe(slug, () => {
      for (const lesson of CATALOG[slug].lessons) {
        it(`${lesson.id}: renders with figures, a quiz and takeaways`, async () => {
          const load = modules[slug].lessons[lesson.id];
          expect(load, `${slug}/${lesson.id} has no module`).toBeDefined();
          const Lesson = (await load()).default;
          const { container } = renderUi(
            <article className="lesson">
              <Lesson />
            </article>,
          );
          expect(container.querySelectorAll('figure').length, 'at least two figures').toBeGreaterThanOrEqual(2);
          expect(container.querySelectorAll('h2').length, 'at least two sections').toBeGreaterThanOrEqual(2);
          expect(screen.getAllByText('Check yourself').length, 'a quiz').toBeGreaterThanOrEqual(1);
          expect(screen.getByText('Remember'), 'takeaways').toBeInTheDocument();
          expect(container.textContent).not.toMatch(/\bundefined\b|\bNaN\b|\[object Object\]/);
        });
      }
    });
  }
});

describe('App routing', () => {
  // Pages suspend while their course and lesson modules load. Rendering inside an async act()
  // lets React retry them once the modules arrive; the first import is also slow under jsdom.
  const slow = { timeout: 15_000 };
  const renderApp = () =>
    act(async () => {
      render(<App />);
    });

  it('shows a course home at /docker', async () => {
    window.history.replaceState({}, '', '/docker');
    await renderApp();
    expect(await screen.findByText(CATALOG.docker.lessons[0].title, {}, slow)).toBeInTheDocument();
  });

  it('shows a lesson at /docker/<lesson>', async () => {
    const lesson = CATALOG.docker.lessons[0];
    window.history.replaceState({}, '', `/docker/${lesson.id}`);
    await renderApp();
    expect(await screen.findByRole('heading', { level: 1, name: lesson.title }, slow)).toBeInTheDocument();
    // The title is set in an effect, which can run just after the heading appears.
    await waitFor(() => expect(document.title).toBe(`${lesson.title} — UnpackDocker`));
  });

  it('shows a friendly 404 for an unknown lesson', async () => {
    window.history.replaceState({}, '', '/docker/not-a-real-lesson');
    await renderApp();
    expect(await screen.findByText('This page got unpacked a little too far.', {}, slow)).toBeInTheDocument();
  });
});
