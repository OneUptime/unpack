# Writing an Unpack topic

Unpack teaches one topic per site (Docker, Kubernetes, Postgres…). Each topic is a short
course of lessons. Every lesson answers **one question** with pictures that move, things
you can poke at, and as few words as possible.

The reference implementation is [`docker/`](./docker). Read it before writing anything:
`figures/Hero.tsx`, `figures/Overview.tsx` and `lessons/what-is-a-container.tsx` show
the quality bar.

## Files

```
src/topics/<slug>/
  meta.ts                 Titles, summaries, lesson order, cheat sheet. The source of truth.
  index.tsx               The module: Hero, Overview and a lazy map of lessons.
  figures/Hero.tsx        Looping animation on the topic home page.
  figures/Overview.tsx    “<Topic> in 60 seconds”: the whole story for a beginner.
  lessons/<lesson-id>.tsx One file per lesson in meta.ts. Default export.
```

`index.tsx` looks like this:

```tsx
import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'lesson-id': () => import('./lessons/lesson-id'),
    // …one entry per lesson in meta.ts, same ids, same order
  },
};

export default mod;
```

Lesson ids, order and titles live in `meta.ts`. The site, the search index, the sitemaps
and the tests are all generated from it, so don't rename or reorder lessons casually.

## What the page already shows

Above your lesson component the page renders the lesson **title** (the question) and a
box called **“The short answer”** with the lesson `summary` from `meta.ts`. Below it, the
page adds the next-lesson card. So your component starts right after the short answer.

## The shape of a lesson

1. **`<Lead>`**: 2 to 3 sentences. The hook: why this matters, or the surprising truth.
2. **2 to 4 sections**, each an `<h2>` that is itself a small question or claim
   (“Why order matters”, “Where does the data live?”). Short paragraphs: 2 to 4 sentences.
3. **At least two figures**:
   - one **step-through** (`steps`, 3 to 7 steps) that builds the mental model piece by piece;
   - one **hands-on** figure: a playground (sliders, toggles), a simulation, or a `Terminal`.
   The best lessons have three.
4. **Real code**: commands, config and output that would actually work, in `CodeBlock`
   or `CodeTabs`, kept short.
5. **Callouts**, used sparingly:
   - `Analogy`: one everyday comparison, where it truly helps;
   - `Warning`: a real-world gotcha people hit;
   - `InProduction`: how it is done in real systems at scale;
   - `Note`: a side fact; `Insight`: the one idea to remember.
6. **`Deeper`**: advanced detail that would slow a beginner down (collapsed by default).
7. **`Quiz`**: one question that checks the *core idea*, not trivia. Four options, a one-
   or two-sentence explanation. The quiz moves the right answer to a slot picked from the
   question, so never name an option by its position ("the first option") in the explanation.
   Pass `ordered` when the options form a sequence, such as numbers, and must keep their order.
8. **`Takeaways`**: exactly three items.

A lesson takes 6 to 9 minutes: roughly 900 to 1,400 words of prose plus the figures.

## Writing rules

- Write for a smart developer who is new to this topic. Short sentences, active voice,
  concrete nouns. Explain *why*, not just *what*.
- Define every term at first use, inline or with `<Term def="…">word</Term>`.
- One idea per paragraph. Use lists for parallel items.
- Be correct. Use realistic numbers and real command output; say “about” or “~” when a
  value varies. Avoid version-specific claims unless you are sure, and then name the version.
- No marketing tone, no filler (“In today’s world…”), no emoji.
- Use typographic punctuation in prose: ’ “ ” – —.
- Step captions: one or two sentences (at most ~30 words) describing what just changed
  in the picture. Bold the key noun with `<b>`, use `<code>` for commands.
- OneUptime (the company behind Unpack) may be mentioned at most once per topic, and only
  where it is genuinely relevant (an OTLP backend, status pages, on-call). No sales copy;
  the site shell already shows a OneUptime call to action.

## Visual rules

- **Use the scene kit.** Don’t hand-draw SVG unless the kit can’t express the idea. If you
  must, use `currentColor` and CSS variables (`var(--accent)`, `var(--ink-3)`,
  `var(--line-2)`), never hex colours.
- **Colour has meaning.** `accent` = “look here, this is what the step is about”.
  `ok` / `warn` / `bad` = healthy / at risk / broken. `info` = a secondary actor.
  `neutral` = everything else. One accent focus per step.
- **Only design tokens.** Text: `text-ink`, `text-ink-2`, `text-ink-3`, `text-ink-4`,
  `text-accent-ink`, `text-on-accent`. Surfaces: `bg-paper`, `bg-surface`, `bg-surface-2`,
  `bg-surface-3`, `bg-stage`, `bg-accent`, `bg-accent-soft`. Borders: `border-line`,
  `border-line-2`, `border-line-3`, `border-accent-line`. Status: `bg-ok-soft text-ok
  border-ok-line` (same for `warn`, `bad`, `info`). Never `text-gray-500` or hex values:
  every figure must work in light and dark mode and in every topic’s accent colour.
- **Mobile first.** Figures must work at 360px wide. `Row` stacks vertically on phones and
  arrows flip automatically. Use `grid sm:grid-cols-2` for side by side. Avoid fixed
  widths over 300px. Keep labels short: node labels ≤ 18 characters, sequence labels
  ≤ 16 characters.
- **Keep scenes stable between steps.** Same layout, different state (`active`, `dim`,
  `ghost`, `tone`), so the change is obvious. Give a `Token`, `Node` or `Brick` the same
  `layoutId` in two places and it animates from one to the other.
- **Every figure has a `title`.** Interactive figures put their controls in
  `controls={<Controls>…</Controls>}` and offer `onReset` when they have state.
- **Hero**: `<Figure variant="hero" steps={…} autoplay loop>` with 3 to 5 steps and
  captions of at most ~22 words. The scene must fit about 560 × 300px on desktop (it sits
  beside the page headline) and read well as a loop. It is the first impression of the
  topic: clear and beautiful, never busy.
- **Overview**: `<Figure title="<Topic> in 60 seconds" steps={…}>` with 5 to 7 steps that
  tell the whole story to a complete beginner. Wrap the scene in
  `<div className="flex min-h-[320px] items-center justify-center">`.

## Code rules

- Import from `'../../../learn'` (plus `react`, `framer-motion`, `lucide-react`). No new
  dependencies.
- **The lesson root is a fragment.** Top-level elements (`<p>`, `<h2>`, `<ul>`, figures,
  callouts) must be direct children so the lesson layout applies. Never wrap a lesson in a
  `<div>`.
- A figure with state is a small component:
  `function CacheLab() { const [x, setX] = useState(…); return <Figure …>…</Figure>; }`.
- No timers without cleanup. Prefer the figure’s step engine (`steps`, `autoplay`) or
  `useSteps`.
- Check that every lucide icon you import exists (there is no `Github` icon, for example).
- TypeScript must pass: `npx tsc --noEmit -p . 2>&1 | grep "src/topics/<slug>/"` prints
  nothing.

## Kit reference

Everything below is exported from `src/learn/index.ts`. Read the source in
`src/figures/` and `src/learn/` for details.

### Figures

- `Figure({ title, kind?, steps?, children, controls?, caption?, autoplay?, loop?, interval?, variant?, minHeight?, onReset?, wide? })`
  - `steps`: one caption per step; turns on the narrated stepper (play, next, keyboard).
  - `children`: a scene, or `(step, api) => scene` to draw each step.
  - `kind`: chip label: `'steps' | 'play' | 'sim' | 'live' | 'compare'`.
  - `variant`: `'default' | 'hero' | 'plain'`. `wide` (default `true`) lets the figure
    break out of the text column.
- `useFigure()` reads the current step inside a figure. `useSteps(count, opts)` is the
  step engine on its own.

### Scene

- `Row({ gap?, align?, justify?, stack? = true, wrap? })`, `Col({ gap?, align? })`: layout.
  `Arrow`s inside take their direction from these.
- `Node({ icon?, label, sub?, tone?, active?, dim?, ghost?, size?: 'sm'|'md'|'lg', stacked?, badge?, status?: 'ok'|'warn'|'bad'|'idle', slot?, children?, layoutId?, onClick? })`:
  a thing (server, process, service). `slot` floats above it: put `Token`s there.
- `Group({ label?, icon?, tone?, dashed? = true, fill?, active?, dim?, children })`:
  a boundary (host, network, namespace, cluster).
- `Arrow({ dir?, label?, flow?, active?, tone?, dashed?, both?, length? })`: a connection.
  `flow` animates traffic along it.
- `Token({ children?, tone?, layoutId?, dot? })`: a moving piece of data.
- `Brick({ label, meta?, icon?, tone?, state?: 'normal'|'active'|'dim'|'ghost'|'solid', size?: 'sm'|'md', delay?, layoutId? })`:
  one labelled block (a layer, a slice of a stack).
- `Layers({ items: { key, label, meta?, tone?, state?, icon? }[], compact?, stagger?, staggerFrom?: 'top'|'bottom' })`:
  a vertical stack of bricks.
- `Chip({ children, tone?, icon?, solid? })`, `SceneNote({ children, tone?, icon? })`
  (a small speech-bubble note), `Stat({ value, label, tone?, size? })`, `StatusDot`.
- `Meter({ label?, value, max?, unit?, tone?, format?, thresholds?: { warn, bad }, height? })`:
  how full something is.
- `KV({ rows: [key, value][], highlight?: number[] })`: a small key/value table.
- `CodeCard({ title?, code, lang?, highlight?: number[], dim?: number[], maxWidth? })`:
  code inside a scene, with lines to highlight or fade. `lang="diff"` colours lines that
  start with `+`, `-` or `~` (git diffs, `terraform plan`).
- `Cells({ items: { key?, label?, tone?, active?, empty? }[], cols?, size? })`: a grid of
  small squares (memory pages, disk blocks, bits, buckets).
- `SceneLabel({ children })`: a small caption under a scene.
- `Sequence({ actors: { key, label, sub?, icon?, tone? }[], messages: { from, to, label, sub?, reply?, tone? }[], step?, rowHeight? })`:
  who sends what to whom, in order. Pass the figure’s `step` to reveal messages one by
  one; `reply` draws a dashed arrow; `from === to` draws a self-call. Five actors fit a
  phone: labels may be wider than the gap between two lanes and stay inside the diagram,
  so don't wrap it in a horizontal scroller.
- `Waterfall({ spans: { key, label, service?, start, end, depth?, tone?, state?, note? }[], total, unit?, ticks?, labelWidth?, format?, layout? })`:
  bars on a time axis: trace spans, build steps, incident timelines. From `sm` up the names
  sit in a column beside the bars; on phones each name sits above its bar. Pass
  `layout="stacked"` to always put names above the bars, e.g. for a waterfall inside a narrow box.

### Charts

- `LineChart({ series: { key, points, tone?, label?, dashed?, area?, step? }[], yMin?, yMax?, height?, threshold?: { value, label?, tone? }, yTicks?, yFormat?, xLabels?, markers?: { at, label?, tone? }[], band?: { from, to, tone?, label? }, legend? })`
- `BarChart({ bars: { key?, label, value, tone?, highlight? }[], max?, height?, format?, showValues? })`
- `Sparkline({ points, tone?, width?, height?, min?, max? })`

### Controls

- `Controls({ children })` lays out the controls row under the stage.
- `Slider({ label, value, min, max, step?, onChange, format?, hint? })`
- `Segmented({ label?, options: { value, label, icon? }[], value, onChange, size? })`
- `Toggle({ label, checked, onChange })`
- `Button({ children, onClick, variant?: 'primary'|'secondary'|'ghost'|'accent'|'danger', icon?, size?, disabled? })`

### Text blocks

- `Lead`, `Analogy`, `Note`, `Warning`, `InProduction`, `Insight` (all take `title?`),
  `Deeper({ title })`, `Term({ def })`, `Quiz({ question, options, answer, explain, ordered? })`,
  `Takeaways({ items })`, `Table({ head, rows, highlightCol? })`,
  `Steps({ items: { title, body? }[] })`, `Kbd`.

### Code

- `CodeBlock({ code, lang?, title?, highlight?, numbers?, caption? })`
- `CodeTabs({ tabs: { label, code, lang?, highlight? }[] })`
- `Terminal<S>({ commands: TermCommand<S>[], state, onState, title?, intro?, height?, prompt? })`:
  a fake shell. Each command is `{ cmd, match?, run(state, input) => { out?, state?, error? }, hidden?, when?(state) }`.
  Suggestion chips let readers run commands with one click. Keep the state small and
  draw it in a scene next to the terminal (see the Docker lesson).

Highlighting languages: `dockerfile`, `bash`, `sql`, `hcl`, `promql`, `ts`, `python`,
`yaml`, `json`, `http`, `ini`, `diff` (and aliases such as `sh`, `js`, `yml`, `tf`).
