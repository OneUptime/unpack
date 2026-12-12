import { beforeEach, describe, expect, it } from 'vitest';
import { DOMAIN_TO_SLUG, REDIRECT_DOMAINS, SITE_LIST, SITES, TOPIC_SITES } from '../src/data/sites';
import { CATALOG, TOTAL_LESSONS, getLesson, lessonIndex } from '../src/content/catalog';
import { isLocalOrPreviewHost, parseRoute, resolveCurrentSiteSlug, routeHref } from '../src/utils/router';
import { oneUptimeHome, utmSource, withUtm } from '../src/shell/oneuptime';

describe('Site registry', () => {
  it('has the hub plus 11 topic sites, each on its own domain', () => {
    expect(SITE_LIST).toHaveLength(12);
    expect(TOPIC_SITES).toHaveLength(11);
    expect(SITE_LIST[0].slug).toBe('hub');
    expect(SITES.hub.domain).toBe('unpackdev.com');

    const domains = SITE_LIST.map((s) => s.domain);
    expect(new Set(domains).size).toBe(domains.length);
    for (const d of domains) expect(d).toMatch(/^unpack[a-z]+\.com$/);
    expect(domains).not.toContain('unpackmonitoring.com');
  });

  it('numbers the series 1–11 in order', () => {
    expect(TOPIC_SITES.map((s) => s.volume)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('maps every domain, www. variant and alias to its site', () => {
    for (const site of SITE_LIST) {
      expect(DOMAIN_TO_SLUG[site.domain]).toBe(site.slug);
      expect(DOMAIN_TO_SLUG[`www.${site.domain}`]).toBe(site.slug);
    }
    expect(DOMAIN_TO_SLUG['unpackk8s.com']).toBe('kubernetes');
    expect(DOMAIN_TO_SLUG['unpackotel.com']).toBe('opentelemetry');
    expect(REDIRECT_DOMAINS['unpackk8s.com']).toBe('https://unpackkubernetes.com');
    expect(REDIRECT_DOMAINS['unpackotel.com']).toBe('https://unpackopentelemetry.com');
  });

  it('gives every site SEO metadata and a OneUptime link', () => {
    for (const site of SITE_LIST) {
      expect(site.seoTitle.length, site.slug).toBeGreaterThan(15);
      expect(site.seoDescription.length, site.slug).toBeGreaterThan(40);
      expect(site.tagline.length, site.slug).toBeGreaterThan(5);
      expect(site.oneUptimeCta.primaryHref).toMatch(/^https:\/\/oneuptime\.com/);
    }
  });

  it('gives every topic its own accent colour', () => {
    const accents = TOPIC_SITES.map((s) => s.accent.toLowerCase());
    expect(new Set(accents).size).toBe(accents.length);
    for (const s of TOPIC_SITES) {
      expect(s.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(s.accentDark).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('OneUptime links', () => {
  it('tags every link with the site it came from', () => {
    expect(utmSource('docker')).toBe('unpack-docker');
    expect(utmSource('kubernetes')).toBe('unpack-kubernetes');
    expect(utmSource('hub')).toBe('unpack');
    for (const site of SITE_LIST) {
      const url = new URL(oneUptimeHome(site.slug, 'header'));
      expect(url.hostname).toBe('oneuptime.com');
      expect(url.searchParams.get('utm_source')).toBe(utmSource(site.slug));
      expect(url.searchParams.get('utm_medium')).toBe('referral');
      expect(url.searchParams.get('utm_campaign')).toBe('unpack');
      expect(url.searchParams.get('utm_content')).toBe('header');
    }
  });

  it('keeps existing query parameters and leaves other hosts alone', () => {
    const tagged = new URL(withUtm('https://oneuptime.com/product/apm?ref=unpackdocker', 'docker', 'cta'));
    expect(tagged.pathname).toBe('/product/apm');
    expect(tagged.searchParams.get('ref')).toBe('unpackdocker');
    expect(tagged.searchParams.get('utm_source')).toBe('unpack-docker');
    expect(tagged.searchParams.get('utm_content')).toBe('cta');
    expect(withUtm('https://app.oneuptime.com/accounts/register', 'sre', 'footer')).toContain('utm_source=unpack-sre');
    expect(withUtm('https://github.com/OneUptime/oneuptime', 'docker', 'cta')).toBe('https://github.com/OneUptime/oneuptime');
    expect(withUtm('not a url', 'docker', 'cta')).toBe('not a url');
  });
});

describe('Curriculum', () => {
  it('covers every topic with 5–10 lessons', () => {
    expect(Object.keys(CATALOG).sort()).toEqual(TOPIC_SITES.map((s) => s.slug).sort());
    for (const [slug, topic] of Object.entries(CATALOG)) {
      expect(topic.slug).toBe(slug);
      expect(topic.lessons.length, slug).toBeGreaterThanOrEqual(5);
      expect(topic.lessons.length, slug).toBeLessThanOrEqual(10);
    }
    expect(TOTAL_LESSONS).toBe(Object.values(CATALOG).reduce((n, t) => n + t.lessons.length, 0));
  });

  it('uses unique, URL-safe lesson ids', () => {
    for (const [slug, topic] of Object.entries(CATALOG)) {
      const ids = topic.lessons.map((l) => l.id);
      expect(new Set(ids).size, slug).toBe(ids.length);
      for (const id of ids) expect(id, `${slug}/${id}`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('phrases each lesson as a question with a one-line answer', () => {
    for (const [slug, topic] of Object.entries(CATALOG)) {
      for (const l of topic.lessons) {
        const where = `${slug}/${l.id}`;
        expect(l.title.trim().endsWith('?'), `${where} title should be a question`).toBe(true);
        expect(l.summary.length, where).toBeGreaterThan(30);
        expect(l.summary.length, where).toBeLessThan(260);
        expect(l.short.split(' ').length, `${where} short label`).toBeLessThanOrEqual(4);
        expect(['Beginner', 'Intermediate', 'Advanced']).toContain(l.level);
        expect(l.minutes, where).toBeGreaterThanOrEqual(3);
        expect(l.minutes, where).toBeLessThanOrEqual(20);
      }
    }
  });

  it('suggests next topics that exist', () => {
    for (const [slug, topic] of Object.entries(CATALOG)) {
      for (const next of topic.next ?? []) {
        expect(next, slug).not.toBe(slug);
        expect(CATALOG[next], `${slug} → ${next}`).toBeDefined();
      }
    }
  });

  it('looks lessons up by id', () => {
    const first = CATALOG.docker.lessons[0];
    expect(getLesson('docker', first.id)).toBe(first);
    expect(getLesson('docker', 'nope')).toBeUndefined();
    expect(getLesson('docker', undefined)).toBeUndefined();
    expect(lessonIndex('docker', first.id)).toBe(0);
  });
});

describe('Routing', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
    delete window.__UNPACK_SITE__;
  });

  it('in production, reads the site from the domain and the lesson from the path', () => {
    expect(parseRoute({ hostname: 'unpackdocker.com', pathname: '/', search: '' })).toEqual({ site: 'docker', lesson: undefined });
    expect(parseRoute({ hostname: 'unpackdocker.com', pathname: '/Volumes/', search: '' })).toEqual({
      site: 'docker',
      lesson: 'volumes',
    });
    expect(parseRoute({ hostname: 'www.unpacksre.com', pathname: '/error-budgets', search: '' })).toEqual({
      site: 'sre',
      lesson: 'error-budgets',
    });
    expect(parseRoute({ hostname: 'unpackdev.com', pathname: '/anything', search: '' })).toEqual({ site: 'hub' });
  });

  it('in development, reads /site/lesson from the path', () => {
    expect(parseRoute({ hostname: 'localhost', pathname: '/', search: '' })).toEqual({ site: 'hub' });
    expect(parseRoute({ hostname: 'localhost', pathname: '/kubernetes', search: '' })).toEqual({
      site: 'kubernetes',
      lesson: undefined,
    });
    expect(parseRoute({ hostname: 'localhost', pathname: '/docker/images-and-layers', search: '' })).toEqual({
      site: 'docker',
      lesson: 'images-and-layers',
    });
    expect(parseRoute({ hostname: 'x.workers.dev', pathname: '/mcp', search: '' }).site).toBe('mcp');
  });

  it('supports ?site= and ?lesson= overrides', () => {
    expect(parseRoute({ hostname: 'localhost', pathname: '/', search: '?site=postgres&lesson=indexes' })).toEqual({
      site: 'postgres',
      lesson: 'indexes',
    });
    expect(parseRoute({ hostname: 'localhost', pathname: '/', search: '?site=nope' })).toEqual({ site: 'hub' });
  });

  it('falls back to the site baked into the page at build time', () => {
    window.__UNPACK_SITE__ = 'sre';
    expect(parseRoute({ hostname: 'example.org', pathname: '/error-budgets', search: '' })).toEqual({
      site: 'sre',
      lesson: 'error-budgets',
    });
  });

  it('resolves the current site from the window location', () => {
    window.history.replaceState({}, '', '/kubernetes');
    expect(resolveCurrentSiteSlug()).toBe('kubernetes');
    window.history.replaceState({}, '', '/');
    expect(resolveCurrentSiteSlug()).toBe('hub');
  });

  it('builds path-based links outside production', () => {
    expect(routeHref({ site: 'hub' })).toBe('/');
    expect(routeHref({ site: 'docker' })).toBe('/docker');
    expect(routeHref({ site: 'docker', lesson: 'volumes' })).toBe('/docker/volumes');
  });

  it('tells local and preview hosts apart from production domains', () => {
    expect(isLocalOrPreviewHost('localhost')).toBe(true);
    expect(isLocalOrPreviewHost('127.0.0.1')).toBe(true);
    expect(isLocalOrPreviewHost('unpack.pages.dev')).toBe(true);
    expect(isLocalOrPreviewHost('preview.workers.dev')).toBe(true);
    expect(isLocalOrPreviewHost('unpackdocker.com')).toBe(false);
  });
});
