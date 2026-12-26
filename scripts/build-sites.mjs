// After `vite build`, write one SEO- and LLM-ready HTML file per site and per
// lesson (with full pre-rendered semantic content inside <div id="root">), plus
// sitemap.xml, robots.txt, llms.txt, llms-full.txt, and per-lesson .md files.
//
// Site and curriculum data come straight from the app's own TypeScript
// (Node 22.18+ strips the types), and lesson content is rendered via Vite's
// SSR loader from the real lesson components so HTML and Markdown never drift.

import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { JSDOM } from 'jsdom';
import { SITE_LIST, SITES } from '../src/data/sites.ts';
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

function renderRichHtml(text) {
  // Convert `inline code` backticks to <code> tags safely.
  return text
    .split('`')
    .map((part, i) => (i % 2 === 1 ? `<code>${escapeHtml(part)}</code>` : escapeHtml(part)))
    .join('');
}

function escapeMdCell(str) {
  return String(str).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

/**
 * Clean pre-rendered React lesson HTML into compact, semantic HTML suitable
 * for non-JS crawlers, LLM fetchers, and readers.
 */
function sanitizeLessonHtml(rawHtml) {
  const dom = new JSDOM(`<div id="wrap">${rawHtml}</div>`);
  const { document } = dom.window;
  const wrap = document.getElementById('wrap');

  // Remove interactive/visual noise that carries no prose value.
  for (const el of wrap.querySelectorAll('svg, button, input, select, textarea, form, script, style')) {
    el.remove();
  }

  // Inside non-stepped figure stages, keep only structured text/code artifacts.
  const KEEP_SELECTOR = 'figure[data-terminal], figure[data-code], pre, table, blockquote';
  for (const stage of wrap.querySelectorAll('[data-figure-stage]')) {
    const kept = [];
    for (const el of stage.querySelectorAll(KEEP_SELECTOR)) {
      if (el.parentElement?.closest(KEEP_SELECTOR)) continue;
      kept.push(el.cloneNode(true));
    }
    stage.innerHTML = '';
    if (kept.length === 0) {
      stage.remove();
    } else {
      for (const node of kept) stage.appendChild(node);
    }
  }

  // Drop decorative class/style/data-framer attributes so static HTML stays lean.
  const KEEP_ATTRS = new Set(['href', 'title', 'open', 'data-lang', 'data-callout', 'data-code', 'data-codetabs', 'data-terminal', 'data-figure', 'data-quiz', 'data-takeaways', 'data-steps']);
  for (const el of wrap.querySelectorAll('*')) {
    for (const attr of Array.from(el.attributes)) {
      if (!KEEP_ATTRS.has(attr.name)) {
        el.removeAttribute(attr.name);
      }
    }
  }

  // Remove empty figures that have no text or code left.
  for (const fig of Array.from(wrap.querySelectorAll('figure[data-figure]'))) {
    const hasContent = fig.querySelector('ol, p, pre, table, figure');
    const capText = fig.querySelector('figcaption')?.textContent?.trim();
    if (!hasContent && !capText) fig.remove();
  }

  // Remove completely empty generic wrapper divs (bottom-up).
  const divs = Array.from(wrap.querySelectorAll('div')).reverse();
  for (const div of divs) {
    if (!div.textContent?.trim() && !div.querySelector('pre, table, hr')) {
      div.remove();
    }
  }

  return wrap.innerHTML.trim();
}

function collapseWs(str) {
  return str.replace(/\s+/g, ' ');
}

function inlineMd(node) {
  if (node.nodeType === 3) {
    return node.nodeValue ?? '';
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return '\n';
  if (tag === 'code' || tag === 'kbd') {
    const text = (node.textContent ?? '').trim();
    if (!text) return '';
    return text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``;
  }
  if (tag === 'dfn') {
    return Array.from(node.childNodes).map(inlineMd).join('');
  }
  const inner = Array.from(node.childNodes).map(inlineMd).join('');
  if (tag === 'strong' || tag === 'b') {
    const t = inner.trim();
    return t ? `**${t}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const t = inner.trim();
    return t ? `*${t}*` : '';
  }
  if (tag === 'a') {
    const href = node.getAttribute('href');
    const t = inner.trim();
    if (!href || !t) return inner;
    return `[${t}](${href})`;
  }
  return inner;
}

function renderListMd(listEl, ordered) {
  const items = Array.from(listEl.children).filter((c) => c.tagName?.toLowerCase() === 'li');
  const lines = [];
  items.forEach((li, idx) => {
    const prefix = ordered ? `${idx + 1}. ` : '- ';
    const text = collapseWs(Array.from(li.childNodes).map(inlineMd).join('')).trim();
    if (text) lines.push(`${prefix}${text}`);
  });
  return lines.length ? `${lines.join('\n')}\n\n` : '';
}

function renderTableMd(tableEl) {
  const rows = Array.from(tableEl.querySelectorAll('tr'));
  if (rows.length === 0) return '';
  const matrix = rows.map((tr) =>
    Array.from(tr.querySelectorAll('th, td')).map((cell) =>
      escapeMdCell(Array.from(cell.childNodes).map(inlineMd).join('')),
    ),
  );
  const cols = Math.max(...matrix.map((r) => r.length));
  if (cols === 0) return '';
  const pad = (r) => Array.from({ length: cols }, (_, i) => r[i] ?? '');
  const header = `| ${pad(matrix[0]).join(' | ')} |`;
  const sep = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`;
  const body = matrix.slice(1).map((r) => `| ${pad(r).join(' | ')} |`);
  return `${[header, sep, ...body].join('\n')}\n\n`;
}

function blockMd(node) {
  if (node.nodeType === 3) {
    const t = collapseWs(node.nodeValue ?? '').trim();
    return t ? `${t}\n\n` : '';
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toLowerCase();

  if (tag === 'h1') return `# ${collapseWs(inlineMd(node)).trim()}\n\n`;
  if (tag === 'h2') return `## ${collapseWs(inlineMd(node)).trim()}\n\n`;
  if (tag === 'h3') return `### ${collapseWs(inlineMd(node)).trim()}\n\n`;
  if (tag === 'h4' || tag === 'h5' || tag === 'h6') return `#### ${collapseWs(inlineMd(node)).trim()}\n\n`;

  if (tag === 'p') {
    const t = collapseWs(Array.from(node.childNodes).map(inlineMd).join('')).trim();
    return t ? `${t}\n\n` : '';
  }

  if (tag === 'pre') {
    const codeEl = node.querySelector('code');
    const lang = codeEl?.getAttribute('data-lang') ?? '';
    const raw = (codeEl ? codeEl.textContent : node.textContent) ?? '';
    const trimmed = raw.replace(/\n+$/, '');
    if (!trimmed) return '';
    const fence = trimmed.includes('```') ? '````' : '```';
    return `${fence}${lang}\n${trimmed}\n${fence}\n\n`;
  }

  if (tag === 'ul') return renderListMd(node, false);
  if (tag === 'ol') return renderListMd(node, true);
  if (tag === 'table') return renderTableMd(node);

  if (tag === 'aside' || tag === 'blockquote') {
    const inner = Array.from(node.childNodes).map(blockMd).join('').trim();
    if (!inner) return '';
    return `${inner.split('\n').map((l) => (l.trim() ? `> ${l}` : '>')).join('\n')}\n\n`;
  }

  if (tag === 'details') {
    const summaryEl = node.querySelector(':scope > summary');
    const summaryText = summaryEl ? collapseWs(summaryEl.textContent ?? '').trim() : '';
    const bodyNodes = Array.from(node.childNodes).filter((c) => c !== summaryEl);
    const body = bodyNodes.map(blockMd).join('').trim();
    let out = '';
    if (summaryText) out += `**${summaryText}**\n\n`;
    if (body) out += `${body}\n\n`;
    return out;
  }

  if (tag === 'figure') {
    const capEl = node.querySelector(':scope > figcaption');
    const capText = capEl ? collapseWs(capEl.textContent ?? '').trim() : '';
    const rest = Array.from(node.childNodes).filter((c) => c !== capEl).map(blockMd).join('').trim();
    let out = '';
    if (capText) {
      const label = node.hasAttribute('data-terminal')
        ? `Terminal: ${capText}`
        : node.hasAttribute('data-code')
          ? `Code: ${capText}`
          : capText;
      out += `### ${label}\n\n`;
    }
    if (rest) out += `${rest}\n\n`;
    return out;
  }

  if (tag === 'hr') return `---\n\n`;

  // Generic container (div, section, article, main, etc.)
  const childElements = Array.from(node.childNodes);
  const hasBlock = childElements.some(
    (c) =>
      c.nodeType === 1 &&
      ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'pre', 'ul', 'ol', 'table', 'aside', 'blockquote', 'details', 'figure', 'section', 'div', 'article'].includes(
        c.tagName.toLowerCase(),
      ),
  );
  if (hasBlock) {
    return childElements.map(blockMd).join('');
  }
  const t = collapseWs(childElements.map(inlineMd).join('')).trim();
  return t ? `${t}\n\n` : '';
}

function htmlToMarkdown(cleanHtml) {
  const dom = new JSDOM(`<div id="wrap">${cleanHtml}</div>`);
  const wrap = dom.window.document.getElementById('wrap');
  const md = Array.from(wrap.childNodes).map(blockMd).join('');
  return md.replace(/\n{3,}/g, '\n\n').trim();
}

/** One HTML document: SEO head tags + pre-rendered semantic fallback inside #root. */
function renderPage({ site, title, description, canonical, structured, bodyHtml, markdownUrl, type = 'website' }) {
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
    `<link rel="alternate" type="text/plain" href="https://${site.domain}/llms.txt" title="LLMs index" />`,
    ...(markdownUrl ? [`<link rel="alternate" type="text/markdown" href="${markdownUrl}" title="Markdown version" />`] : []),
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
  html = html.replace('</head>', `${head.map((l) => `    ${l}`).join('\n')}\n  </head>`);

  const wrappedBody = `<main style="max-width:48rem;margin:0 auto;padding:2rem 1rem;font-family:Inter,system-ui,sans-serif;line-height:1.65">${bodyHtml}</main>`;
  return setMeta(html, /<div id="root"><\/div>/, `<div id="root">${wrappedBody}</div>`);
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

// 1. Pre-render every lesson via Vite SSR so non-JS crawlers and LLMs get full prose & code.
const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
let renderedLessons;
try {
  const ssr = await vite.ssrLoadModule('/src/ssr/renderLessons.tsx');
  renderedLessons = await ssr.renderAllLessons();
} finally {
  await vite.close();
}

const sitesDir = path.join(distDir, '_sites');
const sitemapsDir = path.join(distDir, '_sitemaps');
const robotsDir = path.join(distDir, '_robots');
const llmsDir = path.join(distDir, '_llms');
const mdDir = path.join(distDir, '_md');
for (const dir of [sitesDir, sitemapsDir, robotsDir, llmsDir, mdDir]) {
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
let markdownFiles = 0;
const topicSites = SITE_LIST.filter((s) => s.slug !== 'hub');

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
      hasPart: topicSites.map((s) => ({
        '@type': 'Course',
        name: `${s.topic}, unpacked`,
        url: `https://${s.domain}/`,
        description: s.description,
      })),
    };

    const courseItemsHtml = topicSites
      .map((s) => {
        const meta = CATALOG[s.slug];
        return `<li><a href="https://${s.domain}/"><strong>${escapeHtml(s.name)}</strong></a> (${meta.lessons.length} lessons) — ${escapeHtml(s.description)}</li>`;
      })
      .join('\n');

    const bodyHtml = [
      `<header><h1>Software, unpacked.</h1><p>${escapeHtml(site.seoDescription)}</p></header>`,
      `<section><h2>Courses</h2><ul>${courseItemsHtml}</ul></section>`,
      `<footer><p>Free and open source by <a href="https://oneuptime.com">OneUptime</a> · <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a></p></footer>`,
    ].join('\n');

    fs.writeFileSync(
      path.join(sitesDir, 'hub.html'),
      renderPage({
        site,
        title: site.seoTitle,
        description: site.seoDescription,
        canonical: home,
        structured,
        bodyHtml,
      }),
    );
    pages++;

    // Hub llms.txt
    const hubLlms = [
      `# Unpack by OneUptime`,
      ``,
      `> ${site.seoDescription}`,
      ``,
      `Full course catalog and summaries are available at ${origin}/llms-full.txt. Every individual course also publishes its own \`/llms.txt\`, \`/llms-full.txt\`, and per-lesson \`.md\` Markdown files.`,
      ``,
      `## Courses`,
      ``,
      ...topicSites.map((s) => {
        const meta = CATALOG[s.slug];
        return `- [${s.name}](https://${s.domain}/) ([llms.txt](https://${s.domain}/llms.txt), [llms-full.txt](https://${s.domain}/llms-full.txt)): ${s.description} (${meta.lessons.length} lessons)`;
      }),
      ``,
      `## Lessons by Course`,
      ``,
      ...topicSites.flatMap((s) => {
        const meta = CATALOG[s.slug];
        return [
          `### ${s.name} (https://${s.domain}/)`,
          ``,
          ...meta.lessons.map(
            (l) => `- [${l.title}](https://${s.domain}/${l.id}) ([Markdown](https://${s.domain}/${l.id}.md)) — ${l.level}, ${l.minutes} min: ${l.summary}`,
          ),
          ``,
        ];
      }),
      `## Publisher`,
      ``,
      `- [OneUptime](https://oneuptime.com): Open-source monitoring, status pages, incidents, logs, traces, and metrics.`,
      ``,
    ].join('\n');
    fs.writeFileSync(path.join(llmsDir, 'hub.txt'), hubLlms);

    // Hub llms-full.txt
    const hubLlmsFull = [
      `# Unpack by OneUptime — Complete Course Catalog`,
      ``,
      `> ${site.seoDescription}`,
      ``,
      `Hub: ${origin}/`,
      `Index: ${origin}/llms.txt`,
      ``,
      ...topicSites.flatMap((s) => {
        const meta = CATALOG[s.slug];
        const lines = [
          `---`,
          ``,
          `## ${s.name} — ${meta.headline}`,
          ``,
          `> ${s.seoDescription}`,
          ``,
          `- Site: https://${s.domain}/`,
          `- Index: https://${s.domain}/llms.txt`,
          `- Full textbook: https://${s.domain}/llms-full.txt`,
          ``,
        ];
        if (meta.outcomes?.length) {
          lines.push(`### What you will learn`, ``, ...meta.outcomes.map((o) => `- ${plainText(o)}`), ``);
        }
        lines.push(
          `### Lessons (${meta.lessons.length})`,
          ``,
          `| # | Lesson | Level | Time | Summary | Markdown |`,
          `| --- | --- | --- | --- | --- | --- |`,
          ...meta.lessons.map(
            (l, i) =>
              `| ${i + 1} | [${escapeMdCell(l.title)}](https://${s.domain}/${l.id}) | ${l.level} | ${l.minutes} min | ${escapeMdCell(l.summary)} | [md](https://${s.domain}/${l.id}.md) |`,
          ),
          ``,
        );
        if (meta.cheatsheet?.items?.length) {
          lines.push(
            `### ${meta.cheatsheet.title}`,
            ``,
            `| Command | Description |`,
            `| --- | --- |`,
            ...meta.cheatsheet.items.map((it) => `| \`${escapeMdCell(it.cmd)}\` | ${escapeMdCell(it.does)} |`),
            ``,
          );
        }
        if (meta.faq?.length) {
          lines.push(
            `### FAQ`,
            ``,
            ...meta.faq.flatMap((f) => [`**${plainText(f.q)}**`, ``, plainText(f.a), ``]),
          );
        }
        return lines;
      }),
    ].join('\n');
    fs.writeFileSync(path.join(llmsDir, 'hub-full.txt'), hubLlmsFull);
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

    const topicHomeParts = [
      `<nav><a href="https://unpackdev.com/">Unpack</a> / ${escapeHtml(site.name)}</nav>`,
      `<header><h1>${escapeHtml(meta.headline)}</h1><p>${escapeHtml(site.seoDescription)}</p></header>`,
    ];
    if (meta.outcomes?.length) {
      topicHomeParts.push(
        `<section><h2>What you’ll learn</h2><ul>${meta.outcomes.map((o) => `<li>${renderRichHtml(o)}</li>`).join('')}</ul></section>`,
      );
    }
    topicHomeParts.push(
      `<section><h2>Lessons</h2><ol>${meta.lessons
        .map(
          (l) =>
            `<li><a href="/${l.id}"><strong>${escapeHtml(l.title)}</strong></a> (${escapeHtml(l.level)}, ${l.minutes} min) — ${escapeHtml(l.summary)}</li>`,
        )
        .join('')}</ol></section>`,
    );
    if (meta.glossary?.length) {
      topicHomeParts.push(
        `<section><h2>Glossary</h2><dl>${meta.glossary
          .map((g) => `<dt><strong>${escapeHtml(g.term)}</strong></dt><dd>${renderRichHtml(g.def)}</dd>`)
          .join('')}</dl></section>`,
      );
    }
    if (meta.cheatsheet?.items?.length) {
      topicHomeParts.push(
        `<section><h2>${escapeHtml(meta.cheatsheet.title)}</h2><table><thead><tr><th>Command</th><th>What it does</th></tr></thead><tbody>${meta.cheatsheet.items
          .map((it) => `<tr><td><code>${escapeHtml(it.cmd)}</code></td><td>${escapeHtml(it.does)}</td></tr>`)
          .join('')}</tbody></table></section>`,
      );
    }
    if (meta.faq?.length) {
      topicHomeParts.push(
        `<section><h2>Frequently asked questions</h2>${meta.faq
          .map((f) => `<article><h3>${renderRichHtml(f.q)}</h3><p>${renderRichHtml(f.a)}</p></article>`)
          .join('')}</section>`,
      );
    }
    topicHomeParts.push(
      `<footer><p>Free and open source by <a href="https://oneuptime.com">OneUptime</a> · <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a></p></footer>`,
    );

    fs.writeFileSync(
      path.join(sitesDir, `${site.slug}.html`),
      renderPage({
        site,
        title: site.seoTitle,
        description: site.seoDescription,
        canonical: home,
        structured: { '@context': 'https://schema.org', '@graph': graph },
        bodyHtml: topicHomeParts.join('\n'),
      }),
    );
    pages++;

    const lessonDir = path.join(sitesDir, site.slug);
    const lessonMdDir = path.join(mdDir, site.slug);
    fs.mkdirSync(lessonDir, { recursive: true });
    fs.mkdirSync(lessonMdDir, { recursive: true });

    const lessonMdSections = [];

    for (let i = 0; i < meta.lessons.length; i++) {
      const lesson = meta.lessons[i];
      const prev = meta.lessons[i - 1];
      const next = meta.lessons[i + 1];
      if (!/^[a-z0-9-]+$/.test(lesson.id)) throw new Error(`Bad lesson id "${lesson.id}" in ${site.slug}`);

      const url = `${origin}/${lesson.id}`;
      const mdUrl = `${origin}/${lesson.id}.md`;
      urls.push({ loc: url, priority: '0.8' });

      const rawLessonHtml = renderedLessons[site.slug]?.[lesson.id];
      if (!rawLessonHtml) throw new Error(`Missing SSR markup for ${site.slug}/${lesson.id}`);
      const cleanLessonHtml = sanitizeLessonHtml(rawLessonHtml);
      const bodyMd = htmlToMarkdown(cleanLessonHtml);
      if (!bodyMd || bodyMd.length < 100) {
        throw new Error(`Extracted Markdown for ${site.slug}/${lesson.id} is unexpectedly short (${bodyMd.length} chars)`);
      }

      const navLinksHtml = [
        prev ? `<a href="/${prev.id}">← Previous: ${escapeHtml(prev.short)}</a>` : '',
        next ? `<a href="/${next.id}">Next: ${escapeHtml(next.short)} →</a>` : '',
      ]
        .filter(Boolean)
        .join(' · ');

      const lessonBodyHtml = [
        `<nav><a href="https://unpackdev.com/">Unpack</a> / <a href="/">${escapeHtml(site.name)}</a> / ${escapeHtml(lesson.short)}</nav>`,
        `<article>`,
        `<header><h1>${escapeHtml(lesson.title)}</h1><p>${escapeHtml(lesson.summary)}</p><p>${escapeHtml(lesson.level)} · ${lesson.minutes} min read</p></header>`,
        cleanLessonHtml,
        `</article>`,
        `<footer><p>${navLinksHtml}</p><p><a href="/${lesson.id}.md">Markdown version</a> · <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a></p></footer>`,
      ].join('\n');

      fs.writeFileSync(
        path.join(lessonDir, `${lesson.id}.html`),
        renderPage({
          site,
          title: `${lesson.title} — ${site.name}`,
          description: lesson.summary,
          canonical: url,
          markdownUrl: mdUrl,
          bodyHtml: lessonBodyHtml,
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

      const mdNavLinks = [
        prev ? `- Previous: [${prev.title}](${origin}/${prev.id}.md)` : null,
        next ? `- Next: [${next.title}](${origin}/${next.id}.md)` : null,
        `- Course index: [${site.name} llms.txt](${origin}/llms.txt)`,
        `- Full course: [${site.name} llms-full.txt](${origin}/llms-full.txt)`,
      ].filter(Boolean);

      const lessonMd = [
        `# ${lesson.title}`,
        ``,
        `> ${lesson.summary}`,
        ``,
        `- **Course:** [${site.name}](${home})`,
        `- **Level:** ${lesson.level}`,
        `- **Time:** ${lesson.minutes} min`,
        `- **URL:** ${url}`,
        ``,
        bodyMd,
        ``,
        `---`,
        ``,
        ...mdNavLinks,
        ``,
      ].join('\n');

      fs.writeFileSync(path.join(lessonMdDir, `${lesson.id}.md`), lessonMd);
      markdownFiles++;

      lessonMdSections.push(
        [
          `---`,
          ``,
          `## Lesson ${i + 1}: ${lesson.title}`,
          ``,
          `> ${lesson.summary}`,
          ``,
          `Level: ${lesson.level} · Time: ${lesson.minutes} min · URL: ${url}`,
          ``,
          bodyMd,
          ``,
        ].join('\n'),
      );
    }

    // Topic llms.txt
    const related = (meta.next ?? [])
      .map((rSlug) => SITES[rSlug])
      .filter(Boolean);
    const topicLlms = [
      `# ${site.name} — ${meta.headline}`,
      ``,
      `> ${site.seoDescription}`,
      ``,
      `Created by [OneUptime](https://oneuptime.com). Part of [Unpack](https://unpackdev.com/).`,
      ``,
      `## Full Course`,
      ``,
      `- [Complete course text (llms-full.txt)](${origin}/llms-full.txt): All ${meta.lessons.length} lessons, glossary, cheatsheet, and FAQ in one Markdown document.`,
      ``,
      `## Lessons`,
      ``,
      ...meta.lessons.map(
        (l) => `- [${l.title}](${origin}/${l.id}) ([Markdown](${origin}/${l.id}.md)) — ${l.level}, ${l.minutes} min: ${l.summary}`,
      ),
      ``,
      ...(related.length
        ? [
            `## Related Unpack Courses`,
            ``,
            ...related.map((r) => `- [${r.name}](https://${r.domain}/) ([llms.txt](https://${r.domain}/llms.txt)): ${r.description}`),
            ``,
          ]
        : []),
      `## Hub`,
      ``,
      `- [All Unpack courses](https://unpackdev.com/llms.txt)`,
      ``,
    ].join('\n');
    fs.writeFileSync(path.join(llmsDir, `${site.slug}.txt`), topicLlms);

    // Topic llms-full.txt
    const fullParts = [
      `# ${site.name} — ${meta.headline}`,
      ``,
      `> ${site.seoDescription}`,
      ``,
      `Site: ${home}`,
      `Index: ${origin}/llms.txt`,
      `Publisher: OneUptime (https://oneuptime.com)`,
      ``,
    ];
    if (meta.outcomes?.length) {
      fullParts.push(`## What you will learn`, ``, ...meta.outcomes.map((o) => `- ${plainText(o)}`), ``);
    }
    fullParts.push(...lessonMdSections);
    if (meta.glossary?.length) {
      fullParts.push(
        `---`,
        ``,
        `## Glossary`,
        ``,
        ...meta.glossary.map((g) => `- **${g.term}:** ${plainText(g.def)}`),
        ``,
      );
    }
    if (meta.cheatsheet?.items?.length) {
      fullParts.push(
        `---`,
        ``,
        `## ${meta.cheatsheet.title}`,
        ``,
        `| Command | What it does |`,
        `| --- | --- |`,
        ...meta.cheatsheet.items.map((it) => `| \`${escapeMdCell(it.cmd)}\` | ${escapeMdCell(it.does)} |`),
        ``,
      );
    }
    if (meta.faq?.length) {
      fullParts.push(
        `---`,
        ``,
        `## Frequently Asked Questions`,
        ``,
        ...meta.faq.flatMap((f) => [`### ${plainText(f.q)}`, ``, plainText(f.a), ``]),
      );
    }
    fs.writeFileSync(path.join(llmsDir, `${site.slug}-full.txt`), fullParts.join('\n'));
  }

  fs.writeFileSync(path.join(sitemapsDir, `${site.slug}.xml`), sitemap(urls));
  fs.writeFileSync(
    path.join(robotsDir, `${site.slug}.txt`),
    `User-agent: *
Allow: /

Sitemap: ${home}sitemap.xml
# LLMs: ${home}llms.txt
`,
  );
}

console.log(
  `Generated ${pages} pre-rendered HTML pages, ${markdownFiles} lesson Markdown files, and llms.txt/llms-full.txt for ${SITE_LIST.length} Unpack sites.`,
);
