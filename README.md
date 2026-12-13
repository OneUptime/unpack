# Unpack, by OneUptime

**See how modern software actually works.** Free, visual, interactive courses on the systems behind every app, from the Linux kernel to AI agents. Made by [OneUptime](https://oneuptime.com) and open source under Apache 2.0.

Every lesson answers one question in plain words, and every idea is a figure you can watch, step through and play with.

## The series

| Vol. | Course | Domain |
| ---: | --- | --- |
| — | The hub: one click, unpacked | `unpackdev.com` |
| 01 | Linux | `unpacklinux.com` |
| 02 | Networking | `unpacknetworking.com` |
| 03 | Docker | `unpackdocker.com` |
| 04 | Kubernetes | `unpackkubernetes.com` (alias `unpackk8s.com`) |
| 05 | Terraform | `unpackterraform.com` |
| 06 | PostgreSQL | `unpackpostgres.com` |
| 07 | OpenTelemetry | `unpackopentelemetry.com` (alias `unpackotel.com`) |
| 08 | Prometheus | `unpackprometheus.com` |
| 09 | Observability | `unpackobservability.com` |
| 10 | SRE | `unpacksre.com` |
| 11 | MCP | `unpackmcp.com` |

## How every lesson works

1. **The short answer** sits at the top, in one sentence.
2. **Watch it happen.** Step-through figures add exactly one idea per step, with narration. Press play or use ← →.
3. **Play with it.** Playgrounds and simulations let you change a number and see what breaks; live terminals let you run the real commands.
4. **Check yourself.** One question and three things to remember.

## Run it locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` for the hub. Every course lives at `/<course>` and every lesson at `/<course>/<lesson>`, for example `http://localhost:5173/docker/images-and-layers`. On the real domains the domain picks the course, so the same lesson is `https://unpackdocker.com/images-and-layers`.

```bash
npm run typecheck   # TypeScript
npm test            # registry, curriculum, worker routing, and a render of every lesson
npm run build       # production build plus per-lesson SEO pages
npm run preview     # serve the production build locally
```

## Project layout

```
src/
  data/sites.ts          every site: domain, accent colour, taglines, SEO
  content/               the curriculum (catalog.ts) and its types
  topics/<course>/       one folder per course
    meta.ts              lesson list: titles, one-line answers, levels, minutes
    index.tsx            hero, overview and lazy lesson modules
    figures/             the course's hero and "whole idea in 60 seconds" figures
    lessons/<id>.tsx     one file per lesson
  figures/               the figure kit: step-through frame, scene parts, charts, diagrams
  learn/                 lesson building blocks: callouts, quiz, takeaways, code, terminal
  hub/                   the unpackdev.com home page and its system map
  pages/                 course home and lesson page layouts
  shell/                 header, footer, search, brand
  og/OgCard.tsx          the social share card design (dev only: /?og=<site>)
public/og/               rendered share cards, one per site (scripts/make-og-images.sh)
worker.ts                one Cloudflare Worker for every domain
scripts/build-sites.mjs  writes an HTML page, sitemap and robots.txt per site and per lesson
```

To write or edit a lesson, start with [`src/topics/README.md`](src/topics/README.md): it covers the lesson shape, the writing rules and the whole figure kit.

## Deploying

```bash
npm run build
npx wrangler deploy
```

`worker.ts` serves all domains from one Worker. It 301-redirects `unpackk8s.com` and `unpackotel.com` to their full names and `www.*` to the apex domain, serves each domain its own `robots.txt` and `sitemap.xml`, and gives every lesson its own pre-built page with the right title, description, canonical link and structured data. Unknown pages get the app's own 404 page with a real 404 status. Bundles, logos, icons and share images skip the Worker and are served straight from `dist`, so they don't count against the Workers daily request limit.

The GitHub **Deploy** workflow runs on pushes to `master` once the repository variable `ENABLE_CLOUDFLARE_DEPLOY` is `true` (or when run by hand), and needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.
