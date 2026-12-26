// One Worker serves every Unpack domain. The domain picks the site; the path
// picks the lesson. HTML pages are pre-built per site and per lesson by
// scripts/build-sites.mjs, so every URL has its own title, description and
// canonical link before any JavaScript runs.

import { DOMAIN_TO_SLUG, REDIRECT_DOMAINS, SITES, type SiteSlug } from './src/data/sites';

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const LESSON_ID = /^[a-z0-9-]{1,80}$/;

const STATIC_PREFIXES = ['/assets/', '/brand/', '/icons/', '/og/'];
const STATIC_FILE = /\.(js|mjs|css|json|svg|png|jpg|jpeg|webp|avif|gif|woff2?|ttf|ico|map|txt|xml|webmanifest)$/i;

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

function asset(env: Env, url: URL, pathname: string): Promise<Response> {
  return env.ASSETS.fetch(new Request(new URL(pathname, url.origin)));
}

function html(res: Response, status = res.status): Response {
  return new Response(res.body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
      ...SECURITY_HEADERS,
    },
  });
}

function text(res: Response, type: string): Response {
  return new Response(res.body, {
    status: res.status,
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=3600',
      ...SECURITY_HEADERS,
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const apex = host.startsWith('www.') ? host.slice(4) : host;

    // 1. Short alias domains (unpackk8s.com, unpackotel.com) point at the full names.
    if (REDIRECT_DOMAINS[apex]) {
      return Response.redirect(`${REDIRECT_DOMAINS[apex]}${url.pathname}${url.search}`, 301);
    }

    // 2. www.* goes to the apex domain.
    if (host !== apex && DOMAIN_TO_SLUG[apex]) {
      return Response.redirect(`https://${apex}${url.pathname}${url.search}`, 301);
    }

    // 3. Static files pass straight through. (In production, wrangler.jsonc
    //    serves these paths without running the Worker at all.)
    if (STATIC_PREFIXES.some((p) => url.pathname.startsWith(p)) || url.pathname === '/favicon.svg') {
      return env.ASSETS.fetch(request);
    }

    // 4. Which site? The domain decides in production; on previews (*.workers.dev)
    //    the first path segment does: /docker/images-and-layers.
    const parts = url.pathname
      .split('/')
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    let site: SiteSlug = 'hub';
    let rest = parts;
    const domainSite = DOMAIN_TO_SLUG[host];
    if (domainSite) {
      site = domainSite;
    } else if (parts[0] && parts[0] in SITES) {
      site = parts[0] as SiteSlug;
      rest = parts.slice(1);
    }

    // 5. Per-domain robots.txt, sitemap.xml, llms.txt, llms-full.txt and lesson Markdown.
    if (url.pathname === '/robots.txt') {
      return text(await asset(env, url, `/_robots/${site}.txt`), 'text/plain; charset=utf-8');
    }
    if (url.pathname === '/sitemap.xml') {
      return text(await asset(env, url, `/_sitemaps/${site}.xml`), 'application/xml; charset=utf-8');
    }
    if (url.pathname === '/llms.txt' || (rest.length === 1 && rest[0] === 'llms.txt')) {
      return text(await asset(env, url, `/_llms/${site}.txt`), 'text/plain; charset=utf-8');
    }
    if (url.pathname === '/llms-full.txt' || (rest.length === 1 && rest[0] === 'llms-full.txt')) {
      return text(await asset(env, url, `/_llms/${site}-full.txt`), 'text/plain; charset=utf-8');
    }
    if (site !== 'hub' && rest.length === 1 && rest[0].endsWith('.md')) {
      const id = rest[0].slice(0, -3);
      if (LESSON_ID.test(id)) {
        const md = await asset(env, url, `/_md/${site}/${id}.md`);
        if (md.ok) return text(md, 'text/markdown; charset=utf-8');
      }
      return new Response('Not found\n', {
        status: 404,
        headers: { 'content-type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS },
      });
    }
    if (STATIC_FILE.test(url.pathname)) {
      return env.ASSETS.fetch(request);
    }

    // 6. Pages: a site's home, or one of its lessons.
    if (rest.length === 0) {
      return html(await asset(env, url, `/_sites/${site}.html`));
    }
    if (site !== 'hub' && rest.length === 1 && LESSON_ID.test(rest[0])) {
      const lesson = await asset(env, url, `/_sites/${site}/${rest[0]}.html`);
      if (lesson.ok) return html(lesson);
    }

    // 7. Anything else: the app renders its own "not found" page, with a real 404 status.
    return html(await asset(env, url, `/_sites/${site}.html`), 404);
  },
};
