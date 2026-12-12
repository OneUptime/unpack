import React from 'react';
import type { SiteSlug } from '../data/sites';
import { Motif } from '../shell/Motif';

export function PlaceholderHero({ slug }: { slug: SiteSlug }) {
  return (
    <div className="motif-live relative grid aspect-[16/11] place-items-center overflow-hidden rounded-[28px] border border-line bg-stage bg-grid shadow-xl">
      <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,var(--accent-soft),transparent_70%)]" />
      <Motif slug={slug} className="relative w-[78%]" />
    </div>
  );
}
