// Every link from Unpack to oneuptime.com carries UTM tags, so OneUptime can see
// which Unpack site sent the visit and from which spot on the page.
// Pure string code (no React) so tests and the build script can use it too.

import type { SiteSlug } from '../data/sites.ts';

/** Where a OneUptime link sits on the page. Sent as utm_content. */
export type OneUptimePlacement = 'header' | 'menu' | 'footer' | 'cta' | 'lesson-cta';

export const ONEUPTIME_URL = 'https://oneuptime.com/';

/** utm_source for a site: "unpack-docker", "unpack-kubernetes"… and plain "unpack" for the hub. */
export function utmSource(site: SiteSlug): string {
  return site === 'hub' ? 'unpack' : `unpack-${site}`;
}

function isOneUptimeHost(hostname: string): boolean {
  return hostname === 'oneuptime.com' || hostname.endsWith('.oneuptime.com');
}

/**
 * Add utm_source, utm_medium, utm_campaign and utm_content to a oneuptime.com link.
 * Links to anywhere else (GitHub, for example) come back unchanged.
 */
export function withUtm(href: string, site: SiteSlug, placement: OneUptimePlacement): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href;
  }
  if (!isOneUptimeHost(url.hostname)) return href;
  url.searchParams.set('utm_source', utmSource(site));
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', 'unpack');
  url.searchParams.set('utm_content', placement);
  return url.toString();
}

/** The OneUptime home page, tagged for this site and placement. */
export function oneUptimeHome(site: SiteSlug, placement: OneUptimePlacement): string {
  return withUtm(ONEUPTIME_URL, site, placement);
}
