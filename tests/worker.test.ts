import { describe, expect, it } from 'vitest';
import worker from '../worker';
import { CATALOG } from '../src/content/catalog';
import { SITE_LIST } from '../src/data/sites';

/** A fake asset store holding exactly what scripts/build-sites.mjs writes. */
function createEnv() {
  const files = new Set<string>(['/assets/index-abc123.js', '/favicon.svg', '/brand/oneuptime.svg', '/og/docker.jpg']);
  for (const site of SITE_LIST) {
    files.add(`/_sites/${site.slug}.html`);
    files.add(`/_sitemaps/${site.slug}.xml`);
    files.add(`/_robots/${site.slug}.txt`);
    files.add(`/_llms/${site.slug}.txt`);
    files.add(`/_llms/${site.slug}-full.txt`);
  }
  for (const [slug, topic] of Object.entries(CATALOG)) {
    for (const lesson of topic.lessons) {
      files.add(`/_sites/${slug}/${lesson.id}.html`);
      files.add(`/_md/${slug}/${lesson.id}.md`);
    }
  }

  const requested: string[] = [];
  const env = {
    ASSETS: {
      async fetch(req: Request): Promise<Response> {
        const path = new URL(req.url).pathname;
        requested.push(path);
        return files.has(path) ? new Response(`ASSET:${path}`, { status: 200 }) : new Response('missing', { status: 404 });
      },
    },
  };
  return { env, requested };
}

async function get(url: string) {
  const { env, requested } = createEnv();
  const res = await worker.fetch(new Request(url), env);
  return { res, body: await res.text(), requested };
}

describe('Worker: domains', () => {
  it('301-redirects the short alias domains, keeping path and query', async () => {
    const k8s = await get('https://unpackk8s.com/pods?ref=x');
    expect(k8s.res.status).toBe(301);
    expect(k8s.res.headers.get('location')).toBe('https://unpackkubernetes.com/pods?ref=x');

    const otel = await get('https://www.unpackotel.com/');
    expect(otel.res.status).toBe(301);
    expect(otel.res.headers.get('location')).toBe('https://unpackopentelemetry.com/');
  });

  it('301-redirects www.* to the apex domain', async () => {
    const { res } = await get('https://www.unpackdocker.com/volumes?x=1');
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://unpackdocker.com/volumes?x=1');
  });

  it('serves every domain its own home page', async () => {
    for (const site of SITE_LIST) {
      const { res, body } = await get(`https://${site.domain}/`);
      expect(res.status, site.domain).toBe(200);
      expect(res.headers.get('content-type')).toContain('text/html');
      expect(body).toBe(`ASSET:/_sites/${site.slug}.html`);
    }
  });
});

describe('Worker: lessons', () => {
  it('serves every lesson its own pre-built page', async () => {
    for (const site of SITE_LIST) {
      if (site.slug === 'hub') continue;
      for (const lesson of CATALOG[site.slug].lessons) {
        const { res, body } = await get(`https://${site.domain}/${lesson.id}`);
        expect(res.status, `${site.slug}/${lesson.id}`).toBe(200);
        expect(body).toBe(`ASSET:/_sites/${site.slug}/${lesson.id}.html`);
      }
    }
  });

  it('ignores case and a trailing slash', async () => {
    const lesson = CATALOG.docker.lessons[1].id;
    const { res, body } = await get(`https://unpackdocker.com/${lesson.toUpperCase()}/`);
    expect(res.status).toBe(200);
    expect(body).toBe(`ASSET:/_sites/docker/${lesson}.html`);
  });

  it('answers unknown pages with the site shell and a real 404', async () => {
    const missing = await get('https://unpackdocker.com/not-a-lesson');
    expect(missing.res.status).toBe(404);
    expect(missing.body).toBe('ASSET:/_sites/docker.html');

    const deep = await get('https://unpackdocker.com/a/b/c');
    expect(deep.res.status).toBe(404);

    const hub = await get('https://unpackdev.com/whatever');
    expect(hub.res.status).toBe(404);
    expect(hub.body).toBe('ASSET:/_sites/hub.html');
  });

  it('never looks up odd paths as lesson files', async () => {
    const { res, requested } = await get('https://unpackdocker.com/..%2F_robots%2Fhub');
    expect(res.status).toBe(404);
    expect(requested.every((p) => p === '/_sites/docker.html')).toBe(true);
  });
});

describe('Worker: previews', () => {
  it('routes /site/lesson on *.workers.dev hosts', async () => {
    const lesson = CATALOG.sre.lessons[0].id;
    const home = await get('https://unpack.example.workers.dev/');
    expect(home.body).toBe('ASSET:/_sites/hub.html');

    const site = await get('https://unpack.example.workers.dev/sre');
    expect(site.body).toBe('ASSET:/_sites/sre.html');

    const page = await get(`https://unpack.example.workers.dev/sre/${lesson}`);
    expect(page.res.status).toBe(200);
    expect(page.body).toBe(`ASSET:/_sites/sre/${lesson}.html`);
  });
});

describe('Worker: LLMs and Markdown', () => {
  it('serves each domain its own llms.txt and llms-full.txt', async () => {
    for (const site of SITE_LIST) {
      const idx = await get(`https://${site.domain}/llms.txt`);
      expect(idx.res.status, site.domain).toBe(200);
      expect(idx.body).toBe(`ASSET:/_llms/${site.slug}.txt`);
      expect(idx.res.headers.get('content-type')).toContain('text/plain');

      const full = await get(`https://${site.domain}/llms-full.txt`);
      expect(full.res.status, site.domain).toBe(200);
      expect(full.body).toBe(`ASSET:/_llms/${site.slug}-full.txt`);
      expect(full.res.headers.get('content-type')).toContain('text/plain');
    }
  });

  it('serves every lesson as Markdown at /<lesson>.md (case-insensitive)', async () => {
    for (const site of SITE_LIST) {
      if (site.slug === 'hub') continue;
      for (const lesson of CATALOG[site.slug].lessons) {
        const { res, body } = await get(`https://${site.domain}/${lesson.id}.md`);
        expect(res.status, `${site.slug}/${lesson.id}.md`).toBe(200);
        expect(res.headers.get('content-type')).toContain('text/markdown');
        expect(body).toBe(`ASSET:/_md/${site.slug}/${lesson.id}.md`);
      }
    }

    const first = CATALOG.docker.lessons[0].id;
    const upper = await get(`https://unpackdocker.com/${first.toUpperCase()}.MD`);
    expect(upper.res.status).toBe(200);
    expect(upper.body).toBe(`ASSET:/_md/docker/${first}.md`);
  });

  it('returns 404 for unknown or traversal .md paths', async () => {
    const missing = await get('https://unpackdocker.com/not-a-lesson.md');
    expect(missing.res.status).toBe(404);
    expect(missing.res.headers.get('content-type')).toContain('text/plain');

    const traversal = await get('https://unpackdocker.com/..%2F_robots%2Fhub.md');
    expect(traversal.res.status).toBe(404);
    expect(traversal.requested).toEqual([]);
  });

  it('serves llms.txt, llms-full.txt, and lesson .md on *.workers.dev previews', async () => {
    const lesson = CATALOG.sre.lessons[0].id;
    const idx = await get('https://unpack.example.workers.dev/sre/llms.txt');
    expect(idx.res.status).toBe(200);
    expect(idx.body).toBe('ASSET:/_llms/sre.txt');

    const full = await get('https://unpack.example.workers.dev/sre/llms-full.txt');
    expect(full.res.status).toBe(200);
    expect(full.body).toBe('ASSET:/_llms/sre-full.txt');

    const md = await get(`https://unpack.example.workers.dev/sre/${lesson}.md`);
    expect(md.res.status).toBe(200);
    expect(md.body).toBe(`ASSET:/_md/sre/${lesson}.md`);
  });
});

describe('Worker: robots, sitemaps and static files', () => {
  it('serves each domain its own robots.txt and sitemap.xml', async () => {
    for (const site of SITE_LIST) {
      const robots = await get(`https://${site.domain}/robots.txt`);
      expect(robots.body).toBe(`ASSET:/_robots/${site.slug}.txt`);
      expect(robots.res.headers.get('content-type')).toContain('text/plain');

      const map = await get(`https://${site.domain}/sitemap.xml`);
      expect(map.body).toBe(`ASSET:/_sitemaps/${site.slug}.xml`);
      expect(map.res.headers.get('content-type')).toContain('application/xml');
    }
  });

  it('passes built assets straight through', async () => {
    const js = await get('https://unpackmcp.com/assets/index-abc123.js');
    expect(js.body).toBe('ASSET:/assets/index-abc123.js');

    const icon = await get('https://unpackmcp.com/favicon.svg');
    expect(icon.body).toBe('ASSET:/favicon.svg');

    const card = await get('https://unpackdocker.com/og/docker.jpg');
    expect(card.body).toBe('ASSET:/og/docker.jpg');
  });

  it('sends basic security headers with every page', async () => {
    const { res } = await get('https://unpacklinux.com/');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  });
});
