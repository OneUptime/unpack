import React, { Component, Suspense, lazy, useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { SITES } from './data/sites';
import { TopicSite } from './pages/TopicSite';
import { applyAccent } from './shell/accent';
import { faviconFor } from './shell/favicon';
import { CommandPalette, useCommandPalette } from './shell/CommandPalette';
import { Footer } from './shell/Footer';
import { Header } from './shell/Header';
import { routeKey, useRoute } from './utils/router';
import { ThemeProvider } from './utils/theme';

const HubPage = lazy(() => import('./hub/HubPage'));

class ErrorBoundary extends Component<{ children: React.ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-xl px-4 py-28 text-center">
          <h1 className="headline text-[34px] text-ink">Something didn’t unpack properly.</h1>
          <p className="mt-3 text-[16px] text-ink-3">
            A newer version of the site may have been published. Reloading usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-7 inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-paper"
          >
            Reload the page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageFallback() {
  return (
    <div className="grid min-h-[70vh] place-items-center">
      <div className="size-8 animate-spin rounded-full border-2 border-line-2 border-t-accent" />
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const site = SITES[route.site];
  const palette = useCommandPalette();
  const key = routeKey(route);

  useEffect(() => {
    applyAccent(site);
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icon) icon.href = `data:image/svg+xml,${encodeURIComponent(faviconFor(site))}`;
  }, [site]);

  useEffect(() => {
    if (route.site === 'hub') {
      document.title = site.seoTitle;
    }
  }, [route.site, site]);

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
          <div className="flex min-h-screen flex-col">
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
            >
              Skip to content
            </a>
            <Header site={route.site} />
            <main id="main" className="flex-1">
              <ErrorBoundary resetKey={key}>
                <Suspense fallback={<PageFallback />}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={key}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      {route.site === 'hub' ? <HubPage /> : <TopicSite slug={route.site} lessonId={route.lesson} />}
                    </motion.div>
                  </AnimatePresence>
                </Suspense>
              </ErrorBoundary>
            </main>
            <Footer site={route.site} />
            <CommandPalette open={palette.open} onClose={() => palette.setOpen(false)} />
          </div>
      </MotionConfig>
    </ThemeProvider>
  );
}
