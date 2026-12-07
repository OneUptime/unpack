import { describe, expect, it, beforeEach } from 'vitest';
import {
  DOMAIN_TO_SLUG,
  REDIRECT_DOMAINS,
  SITE_LIST,
  SITES,
  TOPIC_SITES,
} from '../src/data/sites';
import { getSiteUrl, isLocalOrPreviewHost, resolveCurrentSiteSlug } from '../src/utils/siteRouting';

describe('Site registry & multi-domain routing', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
    delete window.__UNPACK_SITE__;
  });

  it('registers all 12 Unpack sites and excludes unpackmonitoring.com', () => {
    expect(SITE_LIST).toHaveLength(12);
    expect(TOPIC_SITES).toHaveLength(11);
    const domains = SITE_LIST.map((s) => s.domain);
    expect(domains).toContain('unpackdev.com');
    expect(domains).toContain('unpackdocker.com');
    expect(domains).toContain('unpackkubernetes.com');
    expect(domains).toContain('unpacknetworking.com');
    expect(domains).toContain('unpackopentelemetry.com');
    expect(domains).toContain('unpackobservability.com');
    expect(domains).toContain('unpacksre.com');
    expect(domains).toContain('unpackprometheus.com');
    expect(domains).toContain('unpacklinux.com');
    expect(domains).toContain('unpackterraform.com');
    expect(domains).toContain('unpackpostgres.com');
    expect(domains).toContain('unpackmcp.com');
    expect(domains).not.toContain('unpackmonitoring.com');
  });

  it('maps alias domains unpackk8s.com and unpackotel.com correctly', () => {
    expect(DOMAIN_TO_SLUG['unpackk8s.com']).toBe('kubernetes');
    expect(DOMAIN_TO_SLUG['unpackotel.com']).toBe('opentelemetry');
    expect(REDIRECT_DOMAINS['unpackk8s.com']).toBe('https://unpackkubernetes.com');
    expect(REDIRECT_DOMAINS['unpackotel.com']).toBe('https://unpackopentelemetry.com');
  });

  it('every site has valid OneUptime CTA and SEO metadata', () => {
    for (const site of SITE_LIST) {
      expect(site.seoTitle.length).toBeGreaterThan(15);
      expect(site.seoDescription.length).toBeGreaterThan(40);
      expect(site.oneUptimeCta.primaryHref).toMatch(/^https:\/\/oneuptime\.com/);
      expect(site.labCount).toBeGreaterThanOrEqual(5);
    }
  });

  it('resolves site slugs from pathname and query string in local dev', () => {
    window.history.replaceState({}, '', '/kubernetes');
    expect(resolveCurrentSiteSlug()).toBe('kubernetes');

    window.history.replaceState({}, '', '/?site=postgres');
    expect(resolveCurrentSiteSlug()).toBe('postgres');

    window.history.replaceState({}, '', '/');
    expect(resolveCurrentSiteSlug()).toBe('hub');
  });

  it('preserves active ?lang= parameter when building sibling site URLs', () => {
    window.history.replaceState({}, '', '/docker?lang=ja');
    expect(getSiteUrl(SITES.kubernetes)).toBe('/kubernetes?lang=ja');
    expect(getSiteUrl(SITES.hub)).toBe('/?lang=ja');

    window.history.replaceState({}, '', '/docker');
    expect(getSiteUrl(SITES.kubernetes)).toBe('/kubernetes');
  });

  it('correctly distinguishes local/preview hosts from production domains', () => {
    expect(isLocalOrPreviewHost('localhost')).toBe(true);
    expect(isLocalOrPreviewHost('127.0.0.1')).toBe(true);
    expect(isLocalOrPreviewHost('preview.workers.dev')).toBe(true);
    expect(isLocalOrPreviewHost('unpackdocker.com')).toBe(false);
  });
});
