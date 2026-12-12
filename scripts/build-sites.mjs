// After `vite build`, write one SEO-ready HTML file per site and per lesson,
// plus a sitemap and robots.txt for every domain. The worker serves them.
//
// Site and curriculum data come straight from the app's own TypeScript
// (Node 22.18+ strips the types), so titles and URLs can never drift.

import fs from 'node:fs';
import path from 'node:path';
import { SITE_LIST } from '../src/data/sites.ts';
import { CATALOG } from '../src/content/catalog.ts';
import { faviconFor } from '../src/shell/favicon.ts';
import { plainText } from '../src/content/richtext.ts';

const distDir = path.resolve(process.cwd(), 'dist');
const baseHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(baseHtmlPath)) {
  console.error('dist/index.html not found. Run `vite build` first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');
const today = new Date().toISOString().slice(0, 10);

const PUBLISHER = {
  '@type': 'Organization',
  name: 'OneUptime',
  url: 'https://oneuptime.com',
};

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function jsonLd(data) {
  // Never let a "</script>" sequence escape the JSON block.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function setMeta(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`index.html is missing ${pattern}`);
  return html.replace(pattern, replacement);
}

/** One HTML document: the app shell with the right title, description, canonical URL and data. */
function renderPage({ site, title, description, canonical, structured, type = 'website' }) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  let html = baseHtml;
  html = setMeta(html, /<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  html = setMeta(html, /<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${d}" />`);
  html = setMeta(html, /<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${t}" />`);
  html = setMeta(html, /<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${d}" />`);
  html = setMeta(html, /<meta\s+property="og:type"[\s\S]*?\/>/, `<meta property="og:type" content="${type}" />`);
  html = setMeta(
    html,
    /<link\s+rel="icon"[\s\S]*?\/>/,
    `<link rel="icon" type="image/svg+xml" href="/icons/${site.slug}.svg" />`,
  );

  const image = `https://${site.domain}/og/${site.slug}.jpg`;
  const imageAlt = escapeHtml(site.slug === 'hub' ? 'Software, unpacked.' : `${site.topic}, unpacked. ${site.tagline}`);
  const head = [
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:site_name" content="${escapeHtml(site.name)} by OneUptime" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${imageAlt}" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<script type="application/ld+json">${jsonLd(structured)}</script>`,
    `<script>window.__UNPACK_SITE__=${JSON.stringify(site.slug)};</script>`,
  ];
  return html.replace('</head>', `${head.map((l) => `    ${l}`).join('\n')}\n  </head>`);
}

function sitemap(urls) {
  const body = urls
    .map(
      ({ loc, priority }) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

const sitesDir = path.join(distDir, '_sites');
const sitemapsDir = path.join(distDir, '_sitemaps');
const robotsDir = path.join(distDir, '_robots');
for (const dir of [sitesDir, sitemapsDir, robotsDir]) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

const iconsDir = path.join(distDir, 'icons');
fs.mkdirSync(iconsDir, { recursive: true });
for (const site of SITE_LIST) {
  fs.writeFileSync(path.join(iconsDir, `${site.slug}.svg`), `${faviconFor(site)}\n`);
  if (!fs.existsSync(path.join(distDir, 'og', `${site.slug}.jpg`))) {
    throw new Error(`Missing share card public/og/${site.slug}.jpg. Run scripts/make-og-images.sh.`);
  }
}

let pages = 0;

for (const site of SITE_LIST) {
  const origin = `https://${site.domain}`;
  const home = `${origin}/`;
  const urls = [{ loc: home, priority: '1.0' }];

  if (site.slug === 'hub') {
    const structured = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Unpack',
      url: home,
      description: site.seoDescription,
      publisher: PUBLISHER,
      hasPart: SITE_LIST.filter((s) => s.slug !== 'hub').map((s) => ({
        '@type': 'Course',
        name: `${s.topic}, unpacked`,
        url: `https://${s.domain}/`,
        description: s.description,
      })),
    };
    fs.writeFileSync(
      path.join(sitesDir, 'hub.html'),
      renderPage({ site, title: site.seoTitle, description: site.seoDescription, canonical: home, structured }),
    );
    pages++;
  } else {
    const meta = CATALOG[site.slug];
    const course = {
      '@type': 'Course',
      name: `${site.topic}, unpacked`,
      url: home,
      description: site.seoDescription,
      provider: PUBLISHER,
      isAccessibleForFree: true,
      inLanguage: 'en',
    };

    // The course, its lessons and what it teaches; plus the FAQ from the course page.
    const graph = [
      {
        ...course,
        ...(meta.outcomes?.length ? { teaches: meta.outcomes.map(plainText) } : {}),
        hasPart: meta.lessons.map((l, i) => ({
          '@type': 'LearningResource',
          position: i + 1,
          name: l.title,
          url: `${origin}/${l.id}`,
          description: l.summary,
        })),
      },
    ];
    if (meta.faq?.length) {
      graph.push({
        '@type': 'FAQPage',
        url: home,
        mainEntity: meta.faq.map((f) => ({
          '@type': 'Question',
          name: plainText(f.q),
          acceptedAnswer: { '@type': 'Answer', text: plainText(f.a) },
        })),
      });
    }

    fs.writeFileSync(
      path.join(sitesDir, `${site.slug}.html`),
      renderPage({
        site,
        title: site.seoTitle,
        description: site.seoDescription,
        canonical: home,
        structured: { '@context': 'https://schema.org', '@graph': graph },
      }),
    );
    pages++;

    const lessonDir = path.join(sitesDir, site.slug);
    fs.mkdirSync(lessonDir, { recursive: true });

    for (const lesson of meta.lessons) {
      if (!/^[a-z0-9-]+$/.test(lesson.id)) throw new Error(`Bad lesson id "${lesson.id}" in ${site.slug}`);
      const url = `${origin}/${lesson.id}`;
      urls.push({ loc: url, priority: '0.8' });
      fs.writeFileSync(
        path.join(lessonDir, `${lesson.id}.html`),
        renderPage({
          site,
          title: `${lesson.title} — ${site.name}`,
          description: lesson.summary,
          canonical: url,
          type: 'article',
          structured: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'LearningResource',
                name: lesson.title,
                description: lesson.summary,
                url,
                educationalLevel: lesson.level,
                timeRequired: `PT${lesson.minutes}M`,
                learningResourceType: 'Interactive lesson',
                isAccessibleForFree: true,
                inLanguage: 'en',
                publisher: PUBLISHER,
                isPartOf: course,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: site.name, item: home },
                  { '@type': 'ListItem', position: 2, name: lesson.short, item: url },
                ],
              },
            ],
          },
        }),
      );
      pages++;
    }
  }

  fs.writeFileSync(path.join(sitemapsDir, `${site.slug}.xml`), sitemap(urls));
  fs.writeFileSync(
    path.join(robotsDir, `${site.slug}.txt`),
    `User-agent: *
Allow: /

Sitemap: ${home}sitemap.xml
`,
  );
}

console.log(`Generated ${pages} SEO pages, plus sitemaps and robots.txt, for ${SITE_LIST.length} Unpack sites.`);
