import { describe, expect, it } from 'vitest';
import worker from '../worker';

function createMockEnv() {
  const requestedPaths: string[] = [];
  const env = {
    ASSETS: {
      async fetch(req: Request): Promise<Response> {
        const u = new URL(req.url);
        requestedPaths.push(u.pathname);
        return new Response(`ASSET:${u.pathname}`, { status: 200 });
      },
    },
  };
  return { env, requestedPaths };
}

describe('Cloudflare Worker multi-domain router', () => {
  it('301-redirects unpackk8s.com and unpackotel.com preserving path and query', async () => {
    const { env } = createMockEnv();

    const k8sRes = await worker.fetch(
      new Request('https://unpackk8s.com/?lang=es#pods'),
      env,
    );
    expect(k8sRes.status).toBe(301);
    expect(k8sRes.headers.get('location')).toBe('https://unpackkubernetes.com/?lang=es');

    const otelRes = await worker.fetch(
      new Request('https://unpackotel.com/?lang=ja'),
      env,
    );
    expect(otelRes.status).toBe(301);
    expect(otelRes.headers.get('location')).toBe('https://unpackopentelemetry.com/?lang=ja');
  });

  it('301-redirects www.* to apex domain', async () => {
    const { env } = createMockEnv();
    const res = await worker.fetch(new Request('https://www.unpackdocker.com/?lang=fr'), env);
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://unpackdocker.com/?lang=fr');
  });

  it('routes every production unpack domain to its bespoke SEO HTML, robots.txt, and sitemap.xml', async () => {
    const pairs: [string, string][] = [
      ['unpackdev.com', 'hub'],
      ['unpackdocker.com', 'docker'],
      ['unpackkubernetes.com', 'kubernetes'],
      ['unpacknetworking.com', 'networking'],
      ['unpackopentelemetry.com', 'opentelemetry'],
      ['unpackobservability.com', 'observability'],
      ['unpacksre.com', 'sre'],
      ['unpackprometheus.com', 'prometheus'],
      ['unpacklinux.com', 'linux'],
      ['unpackterraform.com', 'terraform'],
      ['unpackpostgres.com', 'postgres'],
      ['unpackmcp.com', 'mcp'],
    ];

    for (const [domain, slug] of pairs) {
      const { env, requestedPaths } = createMockEnv();

      const pageRes = await worker.fetch(new Request(`https://${domain}/`), env);
      expect(pageRes.status).toBe(200);
      expect(await pageRes.text()).toBe(`ASSET:/_sites/${slug}.html`);

      const robotsRes = await worker.fetch(new Request(`https://${domain}/robots.txt`), env);
      expect(await robotsRes.text()).toBe(`ASSET:/_robots/${slug}.txt`);

      const sitemapRes = await worker.fetch(new Request(`https://${domain}/sitemap.xml`), env);
      expect(await sitemapRes.text()).toBe(`ASSET:/_sitemaps/${slug}.xml`);

      expect(requestedPaths).toEqual([
        `/_sites/${slug}.html`,
        `/_robots/${slug}.txt`,
        `/_sitemaps/${slug}.xml`,
      ]);
    }
  });

  it('passes static assets and i18n JSON bundles straight through env.ASSETS', async () => {
    const { env } = createMockEnv();

    const i18nRes = await worker.fetch(
      new Request('https://unpackdocker.com/i18n/ja/docker.json'),
      env,
    );
    expect(await i18nRes.text()).toBe('ASSET:/i18n/ja/docker.json');

    const logoRes = await worker.fetch(
      new Request('https://unpackdocker.com/brand/oneuptime-logo-light.svg'),
      env,
    );
    expect(await logoRes.text()).toBe('ASSET:/brand/oneuptime-logo-light.svg');
  });

  it('supports path-based routing on workers.dev preview domains', async () => {
    const { env } = createMockEnv();
    const res = await worker.fetch(
      new Request('https://unpack-sites.oneuptime.workers.dev/postgres'),
      env,
    );
    expect(await res.text()).toBe('ASSET:/_sites/postgres.html');
  });
});
