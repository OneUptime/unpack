import { useEffect, useState } from 'react';
import { DOMAIN_TO_SLUG, SITES, type SiteSlug } from '../data/sites';

declare global {
  interface Window {
    __UNPACK_SITE__?: SiteSlug;
  }
}

export interface Route {
  site: SiteSlug;
  /** Lesson id within a topic site. Undefined means the site's home page. */
  lesson?: string;
}

const NAV_EVENT = 'unpack:navigate';

export function isLocalOrPreviewHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.pages.dev') ||
    hostname.endsWith('.workers.dev')
  );
}

/** True when served from a real unpack*.com domain (one site per domain). */
export function isProductionHost(hostname = currentHost()): boolean {
  return Boolean(DOMAIN_TO_SLUG[hostname]) && !isLocalOrPreviewHost(hostname);
}

function currentHost(): string {
  return typeof window === 'undefined' ? '' : window.location.hostname.toLowerCase();
}

function segments(pathname: string): string[] {
  return pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => decodeURIComponent(s).toLowerCase());
}

/** Work out which site + lesson the current URL points at. */
export function parseRoute(loc: { hostname: string; pathname: string; search: string } = window.location): Route {
  const host = loc.hostname.toLowerCase();
  const parts = segments(loc.pathname);

  // 1. Production: the domain decides the site; the first path segment is the lesson.
  const hostSlug = DOMAIN_TO_SLUG[host];
  if (hostSlug && !isLocalOrPreviewHost(host)) {
    if (hostSlug === 'hub') return { site: 'hub' };
    return { site: hostSlug, lesson: parts[0] };
  }

  // 2. Query override (?site=docker&lesson=images)
  const params = new URLSearchParams(loc.search);
  const qSite = params.get('site')?.toLowerCase();
  if (qSite && qSite in SITES) {
    const site = qSite as SiteSlug;
    return site === 'hub' ? { site } : { site, lesson: params.get('lesson') ?? undefined };
  }

  // 3. Local dev & previews: /docker/images-and-layers
  if (parts[0] && parts[0] in SITES) {
    const site = parts[0] as SiteSlug;
    return site === 'hub' ? { site } : { site, lesson: parts[1] };
  }

  // 4. Static per-domain bootstrap injected at build time
  if (typeof window !== 'undefined' && window.__UNPACK_SITE__ && window.__UNPACK_SITE__ in SITES) {
    const site = window.__UNPACK_SITE__;
    return site === 'hub' ? { site } : { site, lesson: parts[0] };
  }

  return { site: 'hub' };
}

/** The site the current URL belongs to. */
export function resolveCurrentSiteSlug(): SiteSlug {
  if (typeof window === 'undefined') return 'hub';
  return parseRoute().site;
}

/** Build the href for a route, cross-domain in production, path-based elsewhere. */
export function routeHref(target: Route): string {
  const lessonPath = target.lesson ? `/${target.lesson}` : '/';

  if (typeof window === 'undefined') {
    return `https://${SITES[target.site].domain}${lessonPath}`;
  }

  const host = currentHost();
  if (isProductionHost(host)) {
    const currentSite = DOMAIN_TO_SLUG[host];
    if (currentSite === target.site) return lessonPath;
    return `https://${SITES[target.site].domain}${lessonPath}`;
  }

  if (target.site === 'hub') return '/';
  return `/${target.site}${target.lesson ? `/${target.lesson}` : ''}`;
}

/** Whether following this route needs a full page load (another domain). */
export function isExternalRoute(target: Route): boolean {
  if (typeof window === 'undefined') return true;
  const host = currentHost();
  return isProductionHost(host) && DOMAIN_TO_SLUG[host] !== target.site;
}

/** Back-compat: absolute or relative URL for a site's home. */
export function getSiteUrl(target: { slug: SiteSlug }): string {
  return routeHref({ site: target.slug });
}

export function navigate(target: Route, opts: { replace?: boolean; hash?: string } = {}) {
  if (isExternalRoute(target)) {
    window.location.href = routeHref(target) + (opts.hash ? `#${opts.hash}` : '');
    return;
  }
  const href = routeHref(target) + (opts.hash ? `#${opts.hash}` : '');
  if (opts.replace) window.history.replaceState({}, '', href);
  else window.history.pushState({}, '', href);
  window.dispatchEvent(new CustomEvent(NAV_EVENT, { detail: { hash: opts.hash } }));
}

export function routeKey(route: Route): string {
  return `${route.site}/${route.lesson ?? ''}`;
}

/** Subscribe to the current route (pushState + back/forward). */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? { site: 'hub' } : parseRoute(),
  );

  useEffect(() => {
    const update = (e: Event) => {
      const next = parseRoute();
      setRoute((prev) => (routeKey(prev) === routeKey(next) ? prev : next));
      const hash = (e as CustomEvent<{ hash?: string }>).detail?.hash;
      if (e.type === NAV_EVENT) {
        if (hash) {
          requestAnimationFrame(() =>
            document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
          );
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
      }
    };
    window.addEventListener('popstate', update);
    window.addEventListener(NAV_EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(NAV_EVENT, update);
    };
  }, []);

  return route;
}
