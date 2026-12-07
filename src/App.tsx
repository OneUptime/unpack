import React, { Suspense, lazy, useEffect, useState } from 'react';
import { SITES, type SiteSlug } from './data/sites';
import { I18nProvider, useI18n } from './i18n';
import { resolveCurrentSiteSlug } from './utils/siteRouting';
import { ThemeProvider } from './utils/theme';

const HubSite = lazy(() => import('./sites/hub/HubSite'));
const DockerSite = lazy(() => import('./sites/docker/DockerSite'));
const KubernetesSite = lazy(() => import('./sites/kubernetes/KubernetesSite'));
const NetworkingSite = lazy(() => import('./sites/networking/NetworkingSite'));
const OpenTelemetrySite = lazy(() => import('./sites/opentelemetry/OpenTelemetrySite'));
const ObservabilitySite = lazy(() => import('./sites/observability/ObservabilitySite'));
const SreSite = lazy(() => import('./sites/sre/SreSite'));
const PrometheusSite = lazy(() => import('./sites/prometheus/PrometheusSite'));
const LinuxSite = lazy(() => import('./sites/linux/LinuxSite'));
const TerraformSite = lazy(() => import('./sites/terraform/TerraformSite'));
const PostgresSite = lazy(() => import('./sites/postgres/PostgresSite'));
const McpSite = lazy(() => import('./sites/mcp/McpSite'));

function SiteLoadingFallback({ slug }: { slug: SiteSlug }) {
  const site = SITES[slug];
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-9 w-9 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: `${site.accent}40`, borderTopColor: site.accent }}
        />
        <span className="font-mono text-xs text-slate-500">
          {t(`Unpacking ${site.topic}...`)}
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const [slug, setSlug] = useState<SiteSlug>(() => resolveCurrentSiteSlug());

  useEffect(() => {
    const onPopState = () => {
      setSlug(resolveCurrentSiteSlug());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigateSite = (nextSlug: SiteSlug) => {
    const currentParams = new URLSearchParams(window.location.search);
    const lang = currentParams.get('lang');
    const nextPath = nextSlug === 'hub' ? '/' : `/${nextSlug}`;
    const nextSearch = lang ? `?lang=${encodeURIComponent(lang)}` : '';
    window.history.pushState({}, '', `${nextPath}${nextSearch}`);
    setSlug(nextSlug);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const renderSite = () => {
    switch (slug) {
      case 'docker':
        return <DockerSite onNavigateSite={handleNavigateSite} />;
      case 'kubernetes':
        return <KubernetesSite onNavigateSite={handleNavigateSite} />;
      case 'networking':
        return <NetworkingSite onNavigateSite={handleNavigateSite} />;
      case 'opentelemetry':
        return <OpenTelemetrySite onNavigateSite={handleNavigateSite} />;
      case 'observability':
        return <ObservabilitySite onNavigateSite={handleNavigateSite} />;
      case 'sre':
        return <SreSite onNavigateSite={handleNavigateSite} />;
      case 'prometheus':
        return <PrometheusSite onNavigateSite={handleNavigateSite} />;
      case 'linux':
        return <LinuxSite onNavigateSite={handleNavigateSite} />;
      case 'terraform':
        return <TerraformSite onNavigateSite={handleNavigateSite} />;
      case 'postgres':
        return <PostgresSite onNavigateSite={handleNavigateSite} />;
      case 'mcp':
        return <McpSite onNavigateSite={handleNavigateSite} />;
      case 'hub':
      default:
        return <HubSite onNavigateSite={handleNavigateSite} />;
    }
  };

  return (
    <ThemeProvider>
      <I18nProvider siteSlug={slug}>
        <Suspense fallback={<SiteLoadingFallback slug={slug} />}>{renderSite()}</Suspense>
      </I18nProvider>
    </ThemeProvider>
  );
}
