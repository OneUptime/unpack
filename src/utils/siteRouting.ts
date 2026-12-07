import { DOMAIN_TO_SLUG, SITES, type SiteConfig, type SiteSlug } from '../data/sites';

declare global {
  interface Window {
    __UNPACK_SITE__?: SiteSlug;
  }
}

export function isLocalOrPreviewHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.pages.dev') ||
    hostname.endsWith('.workers.dev')
  );
}

export function resolveCurrentSiteSlug(): SiteSlug {
  if (typeof window === 'undefined') {
    return 'hub';
  }

  const host = window.location.hostname.toLowerCase();

  // 1. In production on a dedicated unpack*.com domain, hostname wins
  if (DOMAIN_TO_SLUG[host]) {
    return DOMAIN_TO_SLUG[host];
  }

  // 2. Query parameter override (?site=docker)
  const params = new URLSearchParams(window.location.search);
  const querySite = params.get('site')?.toLowerCase() as SiteSlug | undefined;
  if (querySite && querySite in SITES) {
    return querySite;
  }

  // 3. Path prefix routing for local dev & multi-site preview (/docker, /kubernetes, etc.)
  const firstSegment = window.location.pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase();
  if (firstSegment && firstSegment in SITES) {
    return firstSegment as SiteSlug;
  }

  // 4. Static per-domain build bootstrap injection
  if (window.__UNPACK_SITE__ && window.__UNPACK_SITE__ in SITES) {
    return window.__UNPACK_SITE__;
  }

  return 'hub';
}

export function getSiteUrl(target: SiteConfig): string {
  if (typeof window === 'undefined') {
    return `https://${target.domain}`;
  }
  const host = window.location.hostname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const lang = params.get('lang');
  const langSuffix = lang && lang !== 'en' ? `?lang=${encodeURIComponent(lang)}` : '';

  // On dedicated unpack*.com domains, link directly to the real sibling domain!
  if (!isLocalOrPreviewHost(host) && DOMAIN_TO_SLUG[host]) {
    return `https://${target.domain}${langSuffix ? `/${langSuffix}` : ''}`;
  }
  // Locally or on preview URLs, route cleanly inside the dev server so switching works seamlessly
  return `${target.slug === 'hub' ? '/' : `/${target.slug}`}${langSuffix}`;
}

export function isExternalSiteLink(target: SiteConfig): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  return !isLocalOrPreviewHost(host) && Boolean(DOMAIN_TO_SLUG[host]);
}
