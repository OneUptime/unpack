import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SITES, TOPIC_SITES, type SiteSlug } from '../data/sites';
import { accentStyle } from './accent';
import { ByOneUptime, GitHubMark, OneUptimeLogo, UnpackMark } from './Brand';
import { ThemeToggle } from './Header';
import { Link } from './Link';
import { oneUptimeHome, withUtm } from './oneuptime';

export function Footer({ site }: { site: SiteSlug }) {
  const cta = SITES[site].oneUptimeCta;
  return (
    <footer className="relative mt-32 border-t border-line bg-surface/40">
      <div className="mx-auto max-w-[84rem] px-4 pb-10 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
              <Link to={{ site: 'hub' }} className="inline-flex items-center gap-2.5">
                <UnpackMark className="size-9 text-ink" />
                <span className="text-[26px] font-[720] tracking-[-0.045em] text-ink">unpack</span>
              </Link>
              <span aria-hidden="true" className="h-6 w-px bg-line-2" />
              <ByOneUptime site={site} placement="footer" className="text-[14px]" logoClassName="h-[19px] w-auto" />
            </div>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink-3">
              Free, visual, interactive guides to how modern software actually works. Open source and made with care
              by the team at OneUptime.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <a
                href="https://github.com/OneUptime/unpack"
                target="_blank"
                rel="noopener"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line-2 bg-surface px-3.5 text-[13px] font-medium text-ink-2 shadow-xs transition hover:text-ink"
              >
                <GitHubMark className="size-4" />
                Source on GitHub
              </a>
              <ThemeToggle />
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <div className="eyebrow text-ink-4">The series</div>
              <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {TOPIC_SITES.map((s) => (
                  <li key={s.slug} style={accentStyle(s)} className="accent-scope">
                    <Link to={{ site: s.slug }} className="group flex items-baseline gap-2.5 text-[14px]">
                      <span className="font-mono text-[11px] text-ink-4 tabular">{String(s.volume).padStart(2, '0')}</span>
                      <span className="font-medium text-ink-2 transition group-hover:text-accent-ink">{s.topic}</span>
                      <span className="hidden truncate font-mono text-[11px] text-ink-4 lg:inline">{s.domain}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="eyebrow text-ink-4">Made by</div>
              <a href={oneUptimeHome(site, 'footer')} target="_blank" rel="noopener" className="mt-4 inline-block">
                <OneUptimeLogo className="h-6 w-auto" />
              </a>
              <p className="mt-3 text-[13.5px] leading-relaxed text-ink-3">{cta.body}</p>
              <a
                href={withUtm(cta.primaryHref, site, 'footer')}
                target="_blank"
                rel="noopener"
                className="mt-4 inline-flex items-center gap-1 text-[13.5px] font-semibold text-ink underline decoration-line-3 underline-offset-4 hover:decoration-ink"
              >
                {cta.primaryLabel}
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col justify-between gap-3 border-t border-line pt-6 text-[12.5px] text-ink-4 sm:flex-row">
          <span>© {new Date().getFullYear()} OneUptime, Inc. Content and code under the Apache 2.0 licence.</span>
          <span className="font-mono">Learn by watching. Learn by doing.</span>
        </div>
      </div>
    </footer>
  );
}
