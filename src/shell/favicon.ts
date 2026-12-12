// The Unpack mark as a favicon: three tiles in the box, one lifted out in the
// site's accent colour. Pure string code so the build script can use it too.

export function faviconSvg(accent: string | 'spectrum'): string {
  const lifted =
    accent === 'spectrum'
      ? '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#fb7185"/></linearGradient></defs>'
      : '';
  const fill = accent === 'spectrum' ? 'url(#g)' : accent;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    lifted,
    '<rect width="64" height="64" rx="15" fill="#0b0b0f"/>',
    '<g transform="translate(8.5 5) scale(1.5)">',
    '<rect x="3.5" y="12.5" width="8.5" height="8.5" rx="2.3" fill="#fbfaf8"/>',
    '<rect x="3.5" y="22.5" width="8.5" height="8.5" rx="2.3" fill="#fbfaf8" opacity="0.55"/>',
    '<rect x="13.5" y="22.5" width="8.5" height="8.5" rx="2.3" fill="#fbfaf8"/>',
    `<rect x="17" y="5" width="10" height="10" rx="2.6" fill="${fill}" transform="rotate(14 22 10)"/>`,
    '</g></svg>',
  ].join('');
}

/** Lighter accents read better on the dark tile, so prefer each site's dark-mode accent. */
export function faviconFor(site: { slug: string; accentDark: string }): string {
  return faviconSvg(site.slug === 'hub' ? 'spectrum' : site.accentDark);
}
