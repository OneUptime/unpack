interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const REDIRECTS: Record<string, string> = {
  'unpackk8s.com': 'https://unpackkubernetes.com',
  'www.unpackk8s.com': 'https://unpackkubernetes.com',
  'unpackotel.com': 'https://unpackopentelemetry.com',
  'www.unpackotel.com': 'https://unpackopentelemetry.com',
};

const HOST_TO_SLUG: Record<string, string> = {
  'unpackdev.com': 'hub',
  'unpackdocker.com': 'docker',
  'unpackkubernetes.com': 'kubernetes',
  'unpacknetworking.com': 'networking',
  'unpackopentelemetry.com': 'opentelemetry',
  'unpackobservability.com': 'observability',
  'unpacksre.com': 'sre',
  'unpackprometheus.com': 'prometheus',
  'unpacklinux.com': 'linux',
  'unpackterraform.com': 'terraform',
  'unpackpostgres.com': 'postgres',
  'unpackmcp.com': 'mcp',
};

const VALID_SLUGS = new Set(Object.values(HOST_TO_SLUG));

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // 1. Dedicated alias redirects (unpackk8s.com -> unpackkubernetes.com, unpackotel.com -> unpackopentelemetry.com)
    if (REDIRECTS[host]) {
      return Response.redirect(`${REDIRECTS[host]}${url.pathname}${url.search}`, 301);
    }

    // 2. Canonicalize www.* -> apex domain
    if (host.startsWith('www.') && HOST_TO_SLUG[host.slice(4)]) {
      return Response.redirect(
        `https://${host.slice(4)}${url.pathname}${url.search}`,
        301,
      );
    }

    // 3. Static asset passthrough (/assets/*, /brand/*, /i18n/*, /favicon.svg)
    const isStaticAsset =
      url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/brand/') ||
      url.pathname.startsWith('/i18n/') ||
      url.pathname === '/favicon.svg' ||
      /\.(js|css|json|svg|png|jpg|jpeg|webp|woff2?|ico|map)$/i.test(url.pathname);

    if (isStaticAsset) {
      return env.ASSETS.fetch(request);
    }

    // 4. Determine active site slug (from hostname on custom domains, or path on *.workers.dev previews)
    let slug = HOST_TO_SLUG[host];
    if (!slug) {
      const seg = url.pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase();
      slug = seg && VALID_SLUGS.has(seg) ? seg : 'hub';
    }

    // 5. Per-domain robots.txt and sitemap.xml
    if (url.pathname === '/robots.txt') {
      const res = await env.ASSETS.fetch(new Request(new URL(`/_robots/${slug}.txt`, url.origin)));
      return new Response(res.body, {
        status: res.status,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' },
      });
    }

    if (url.pathname === '/sitemap.xml') {
      const res = await env.ASSETS.fetch(new Request(new URL(`/_sitemaps/${slug}.xml`, url.origin)));
      return new Response(res.body, {
        status: res.status,
        headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
      });
    }

    // 6. Serve per-domain SEO-tailored HTML
    const htmlRes = await env.ASSETS.fetch(new Request(new URL(`/_sites/${slug}.html`, url.origin)));
    return new Response(htmlRes.body, {
      status: htmlRes.status,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300',
      },
    });
  },
};
