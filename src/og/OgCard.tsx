import React, { useEffect } from 'react';
import { CATALOG, TOTAL_LESSONS } from '../content/catalog';
import { SITES, TOPIC_SITES, type SiteSlug, type TopicSlug } from '../data/sites';
import { accentStyle, applyAccent } from '../shell/accent';
import { SiteIcon, UnpackMark } from '../shell/Brand';
import { Motif } from '../shell/Motif';

// Social share cards (1200 × 630). Development only: open /?og=<site> and
// scripts/make-og-images.sh screenshots each one into public/og/.

function HubArt() {
  return (
    <div className="grid grid-cols-4 gap-4">
      {TOPIC_SITES.map((s) => (
        <div
          key={s.slug}
          style={accentStyle(s)}
          className="accent-scope grid size-[104px] place-items-center rounded-[26px] bg-accent text-on-accent shadow-lg"
        >
          <SiteIcon name={s.icon} className="size-11" />
        </div>
      ))}
      <div className="grid size-[104px] place-items-center rounded-[26px] border-2 border-dashed border-line-3 text-ink-3">
        <UnpackMark className="size-12 text-ink" />
      </div>
    </div>
  );
}

export default function OgCard({ slug }: { slug: SiteSlug }) {
  const site = SITES[slug];
  const isHub = slug === 'hub';
  const lessons = isHub ? TOTAL_LESSONS : CATALOG[slug as TopicSlug].lessons.length;

  useEffect(() => {
    applyAccent(site);
    document.body.style.margin = '0';
    document.title = `og:${slug}`;
  }, [site, slug]);

  return (
    <div style={{ width: 1200, height: 630 }} className="relative overflow-hidden bg-paper font-sans">
      <div className="bg-grid absolute inset-0 opacity-80" />
      <div
        className={`absolute inset-0 ${
          isHub ? 'hub-aurora' : 'bg-[radial-gradient(55%_75%_at_82%_45%,var(--accent-soft-2),transparent_72%)]'
        }`}
      />

      <div className="relative flex h-full">
        <div className="flex w-[660px] shrink-0 flex-col justify-between py-[64px] pl-[72px]">
          <div className="flex items-center gap-3.5">
            <UnpackMark className="size-12 text-ink" />
            <span className="inline-flex items-baseline text-[38px] font-[720] tracking-[-0.045em]">
              <span className="text-ink">unpack</span>
              {!isHub && <span className="font-[560] text-accent-ink">/{slug}</span>}
            </span>
          </div>

          <div>
            <div className="display text-[104px] text-ink">
              {isHub ? 'Software,' : `${site.topic},`}
              <br />
              <span className={isHub ? 'spectrum-text' : 'text-accent'}>unpacked.</span>
            </div>
            <p className="balance mt-7 max-w-[540px] text-[31px] leading-[1.3] tracking-[-0.01em] text-ink-2">
              {isHub ? 'See how modern software actually works.' : site.tagline}
            </p>
          </div>

          <div className="flex items-center gap-4 text-[22px] text-ink-3">
            <span>
              {isHub ? `${TOPIC_SITES.length} courses · ${lessons} lessons` : `${lessons} interactive lessons`} · free
            </span>
            <span className="text-ink-4">·</span>
            <span className="font-mono text-[20px]">{site.domain}</span>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center pr-[64px]">
          {isHub ? (
            <HubArt />
          ) : (
            <div className="grid h-[460px] w-[440px] place-items-center rounded-[44px] border border-accent-line bg-surface shadow-xl">
              <div className="grid h-[400px] w-[384px] place-items-center rounded-[34px] bg-accent-soft">
                <Motif slug={slug} className="w-[340px]" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
