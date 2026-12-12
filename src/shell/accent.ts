import type React from 'react';
import type { SiteConfig } from '../data/sites';

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Text colour to put on top of an accent fill. */
export function onAccent(hex: string): string {
  return luminance(hex) > 0.28 ? '#0a0a0c' : '#ffffff';
}

export function accentVars(site: Pick<SiteConfig, 'accent' | 'accentDark'>): Record<string, string> {
  return {
    '--accent-l': site.accent,
    '--accent-d': site.accentDark,
    '--on-accent-l': onAccent(site.accent),
    '--on-accent-d': onAccent(site.accentDark),
  };
}

/** Inline style for an element with the `accent-scope` class. */
export function accentStyle(site: Pick<SiteConfig, 'accent' | 'accentDark'>): React.CSSProperties {
  return accentVars(site) as React.CSSProperties;
}

/** Apply a site's accent to the whole document. */
export function applyAccent(site: Pick<SiteConfig, 'accent' | 'accentDark'>) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(accentVars(site))) root.style.setProperty(k, v);
}
