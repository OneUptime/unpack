import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../src/utils/theme';
import { I18nProvider } from '../src/i18n';
import { type SiteSlug } from '../src/data/sites';

import HubSite from '../src/sites/hub/HubSite';
import DockerSite from '../src/sites/docker/DockerSite';
import KubernetesSite from '../src/sites/kubernetes/KubernetesSite';
import NetworkingSite from '../src/sites/networking/NetworkingSite';
import OpenTelemetrySite from '../src/sites/opentelemetry/OpenTelemetrySite';
import ObservabilitySite from '../src/sites/observability/ObservabilitySite';
import SreSite from '../src/sites/sre/SreSite';
import PrometheusSite from '../src/sites/prometheus/PrometheusSite';
import LinuxSite from '../src/sites/linux/LinuxSite';
import TerraformSite from '../src/sites/terraform/TerraformSite';
import PostgresSite from '../src/sites/postgres/PostgresSite';
import McpSite from '../src/sites/mcp/McpSite';

const SITE_COMPONENTS: { slug: SiteSlug; Component: React.ComponentType; domain: string }[] = [
  { slug: 'hub', Component: HubSite, domain: 'unpackdev.com' },
  { slug: 'docker', Component: DockerSite, domain: 'unpackdocker.com' },
  { slug: 'kubernetes', Component: KubernetesSite, domain: 'unpackkubernetes.com' },
  { slug: 'networking', Component: NetworkingSite, domain: 'unpacknetworking.com' },
  { slug: 'opentelemetry', Component: OpenTelemetrySite, domain: 'unpackopentelemetry.com' },
  { slug: 'observability', Component: ObservabilitySite, domain: 'unpackobservability.com' },
  { slug: 'sre', Component: SreSite, domain: 'unpacksre.com' },
  { slug: 'prometheus', Component: PrometheusSite, domain: 'unpackprometheus.com' },
  { slug: 'linux', Component: LinuxSite, domain: 'unpacklinux.com' },
  { slug: 'terraform', Component: TerraformSite, domain: 'unpackterraform.com' },
  { slug: 'postgres', Component: PostgresSite, domain: 'unpackpostgres.com' },
  { slug: 'mcp', Component: McpSite, domain: 'unpackmcp.com' },
];

function renderWithProviders(slug: SiteSlug, ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <I18nProvider siteSlug={slug}>{ui}</I18nProvider>
    </ThemeProvider>,
  );
}

describe('All 12 Unpack sites render & interactive studio controls', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.dir = 'ltr';
    document.documentElement.lang = 'en';
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  for (const { slug, Component, domain } of SITE_COMPONENTS) {
    it(`renders ${slug} (${domain}) in clean Light Mode with OneUptime logo, sibling domains, and interactive labs`, () => {
      const { container } = renderWithProviders(slug, <Component />);

      // Defaults to light theme
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      // Has editorial main heading
      const h1 = container.querySelector('h1');
      expect(h1).not.toBeNull();
      expect((h1?.textContent ?? '').trim().length).toBeGreaterThan(4);

      // Includes official OneUptime logos
      const logos = screen.getAllByAltText('OneUptime');
      expect(logos.length).toBeGreaterThanOrEqual(2);

      // Lists sibling Unpack domains in network section, excluding unpackmonitoring.com
      const networkSection = container.querySelector('#all-unpack-sites');
      expect(networkSection).not.toBeNull();
      expect(networkSection?.textContent).toContain('unpackdocker.com');
      expect(networkSection?.textContent).toContain('unpackkubernetes.com');
      expect(networkSection?.textContent).toContain('unpackmcp.com');
      expect(networkSection?.textContent).not.toContain('unpackmonitoring.com');

      // Topic sites default to focused Guided Lesson 01 and expose all 5+ labs in Labs Only mode
      if (slug !== 'hub') {
        const guidedSections = container.querySelectorAll('section.chapter-section');
        expect(guidedSections.length).toBe(1);

        const labsOnlyBtn = screen.getByRole('button', { name: /Labs Only/i });
        fireEvent.click(labsOnlyBtn);
        expect(container.querySelector('article.labs-only-mode')).not.toBeNull();

        const labs = container.querySelectorAll('[data-interactive-lab="true"]');
        expect(labs.length).toBeGreaterThanOrEqual(5);
      }
    });
  }

  it('supports Guided lesson stepping, Full Guide view, Light -> Dark toggle, and Arabic RTL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ 'Start Learning': 'ابدأ التعلم' }),
    } as Response);

    const { container } = renderWithProviders('docker', <DockerSite />);

    // 1. Default Guided mode starts on Lesson 1 and advances to Lesson 2
    expect(container.textContent).toContain('CHAPTER 01');
    fireEvent.click(screen.getByRole('button', { name: /Next Lesson/i }));
    expect(container.textContent).toContain('CHAPTER 02');
    expect(container.querySelectorAll('section.chapter-section').length).toBe(1);

    // 2. Full Guide renders all chapters at once
    fireEvent.click(screen.getByRole('button', { name: /Full Guide/i }));
    expect(container.querySelectorAll('section.chapter-section').length).toBeGreaterThanOrEqual(6);

    // 3. Light -> Dark theme toggle
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(screen.getByLabelText('Toggle color theme'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // 4. Language picker switches to Arabic and sets RTL direction
    fireEvent.click(screen.getByLabelText('Choose language'));
    fireEvent.click(screen.getByText('العربية'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar');
      expect(document.documentElement.dir).toBe('rtl');
    });

    fetchSpy.mockRestore();
  });
});
