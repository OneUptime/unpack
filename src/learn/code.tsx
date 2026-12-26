import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, CornerDownLeft } from 'lucide-react';
import { diffKind, highlight, normalizeLang } from './highlight';
import { useStaticRender } from '../utils/staticRender';

/* ------------------------------------------------------------------ */
/* Copy button                                                         */
/* ------------------------------------------------------------------ */

export function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy to clipboard"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        });
      }}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium text-ink-3 transition hover:bg-surface-2 hover:text-ink ${className}`}
    >
      {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Code block (with optional tabs)                                     */
/* ------------------------------------------------------------------ */

function CodeLines({
  code,
  lang,
  highlight: hl = [],
  numbers = false,
}: {
  code: string;
  lang: string;
  highlight?: number[];
  numbers?: boolean;
}) {
  const lines = code.replace(/\n$/, '').split('\n');
  const isDiff = normalizeLang(lang) === 'diff';
  return (
    <pre className="ltr overflow-x-auto py-4 font-mono text-[13.5px] leading-[1.75]">
      {lines.map((line, i) => {
        const isHl = hl.includes(i + 1);
        const dk = isDiff ? diffKind(line) : null;
        const bg = isHl ? 'bg-accent-soft' : dk === 'add' ? 'bg-ok-soft' : dk === 'del' ? 'bg-bad-soft' : dk === 'chg' ? 'bg-warn-soft' : '';
        return (
          <div key={i} className={`relative flex pr-5 ${bg}`}>
            {isHl && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />}
            {numbers && (
              <span className="w-10 shrink-0 select-none pr-3 text-right text-ink-4">{i + 1}</span>
            )}
            <span
              className={numbers ? '' : 'pl-5'}
              dangerouslySetInnerHTML={{ __html: highlight(line, lang) || '&nbsp;' }}
            />
          </div>
        );
      })}
    </pre>
  );
}

export function CodeBlock({
  code,
  lang = 'text',
  title,
  highlight: hl,
  numbers = false,
  caption,
}: {
  code: string;
  lang?: string;
  /** File name or label shown in the header. */
  title?: React.ReactNode;
  /** 1-based line numbers to highlight. */
  highlight?: number[];
  numbers?: boolean;
  caption?: React.ReactNode;
}) {
  const isStatic = useStaticRender();
  if (isStatic) {
    return (
      <figure data-code="">
        {title ? <figcaption>{title}</figcaption> : null}
        <pre>
          <code data-lang={lang ?? ''}>{code.replace(/\n$/, '')}</code>
        </pre>
        {caption ? <p>{caption}</p> : null}
      </figure>
    );
  }
  return (
    <div className="blk overflow-hidden rounded-[18px] border border-line bg-surface shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/50 py-1.5 pl-4 pr-2">
        <span className="truncate font-mono text-[12px] text-ink-3">{title ?? lang}</span>
        <CopyButton text={code} />
      </div>
      <CodeLines code={code} lang={lang} highlight={hl} numbers={numbers} />
      {caption && <div className="border-t border-line px-5 py-3 text-[13.5px] text-ink-3">{caption}</div>}
    </div>
  );
}

export function CodeTabs({
  tabs,
}: {
  tabs: { label: string; code: string; lang?: string; highlight?: number[] }[];
}) {
  const isStatic = useStaticRender();
  const [active, setActive] = useState(0);
  if (isStatic) {
    return (
      <div data-codetabs="">
        {tabs.map((t) => (
          <section key={t.label}>
            <h4>{t.label}</h4>
            <pre>
              <code data-lang={t.lang ?? ''}>{t.code.replace(/\n$/, '')}</code>
            </pre>
          </section>
        ))}
      </div>
    );
  }
  const tab = tabs[active];
  return (
    <div className="blk overflow-hidden rounded-[18px] border border-line bg-surface shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/50 pr-2">
        <div className="no-scrollbar flex overflow-x-auto">
          {tabs.map((t, i) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setActive(i)}
              className={`relative whitespace-nowrap px-4 py-2.5 font-mono text-[12px] transition ${i === active ? 'text-ink' : 'text-ink-3 hover:text-ink-2'}`}
            >
              {t.label}
              {i === active && <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-accent" />}
            </button>
          ))}
        </div>
        <CopyButton text={tab.code} />
      </div>
      <CodeLines code={tab.code} lang={tab.lang ?? 'text'} highlight={tab.highlight} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive terminal                                                */
/* ------------------------------------------------------------------ */

export interface TermCommand<S> {
  /** The command exactly as a learner would type it. Also shown as a suggestion chip. */
  cmd: string;
  /** Custom matcher for other spellings. Default: same words as `cmd`. */
  match?: (input: string) => boolean;
  /** Produce output and (optionally) the next state. */
  run: (state: S, input: string) => { out?: string | string[]; state?: S; error?: boolean };
  /** Don't show as a suggestion chip. */
  hidden?: boolean;
  /** Only suggest while this is true. */
  when?: (state: S) => boolean;
}

type Line = { kind: 'cmd' | 'out' | 'err' | 'info'; text: string };

const norm = (s: string) => s.trim().replace(/\s+/g, ' ');

export function Terminal<S>({
  commands,
  state,
  onState,
  title = 'bash',
  intro = [],
  height = 300,
  prompt = '$',
  className = '',
  suggest = true,
}: {
  commands: TermCommand<S>[];
  state: S;
  onState?: (s: S) => void;
  title?: string;
  intro?: string[];
  height?: number;
  prompt?: string;
  className?: string;
  /** Show suggestion chips under the terminal. */
  suggest?: boolean;
}) {
  const isStatic = useStaticRender();
  const [lines, setLines] = useState<Line[]>(() => intro.map((t) => ({ kind: 'info' as const, text: t })));
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, input]);

  const execute = (raw: string) => {
    const text = norm(raw);
    if (!text) return;
    setHistory((h) => [...h, text]);
    setHIndex(-1);
    if (text === 'clear') {
      setLines([]);
      return;
    }
    const next: Line[] = [{ kind: 'cmd', text }];
    if (text === 'help') {
      next.push({ kind: 'info', text: 'Try one of these:' });
      commands.filter((c) => !c.hidden).forEach((c) => next.push({ kind: 'info', text: `  ${c.cmd}` }));
      setLines((l) => [...l, ...next]);
      return;
    }
    const found = commands.find((c) => (c.match ? c.match(text) : norm(c.cmd) === text));
    if (!found) {
      const head = text.split(' ')[0];
      const known = commands.some((c) => c.cmd.split(' ')[0] === head);
      next.push({
        kind: 'err',
        text: known
          ? `This sandbox only knows a few ${head} commands. Type "help" or pick one below.`
          : `command not found: ${head} — type "help" to see what works here`,
      });
      setLines((l) => [...l, ...next]);
      return;
    }
    const res = found.run(stateRef.current, text);
    const out = res.out === undefined ? [] : Array.isArray(res.out) ? res.out : res.out.split('\n');
    out.forEach((t) => next.push({ kind: res.error ? 'err' : 'out', text: t }));
    setLines((l) => [...l, ...next]);
    if (res.state !== undefined) onState?.(res.state);
  };

  const typeOut = (cmd: string) => {
    if (typing) return;
    setTyping(true);
    setInput('');
    let i = 0;
    const tick = () => {
      i += 1;
      setInput(cmd.slice(0, i));
      if (i < cmd.length) {
        window.setTimeout(tick, 14 + Math.random() * 22);
      } else {
        window.setTimeout(() => {
          execute(cmd);
          setInput('');
          setTyping(false);
        }, 220);
      }
    };
    window.setTimeout(tick, 60);
  };

  const suggestions = commands.filter((c) => !c.hidden && (!c.when || c.when(state)));

  if (isStatic) {
    const transcriptLines: string[] = [];
    for (const c of commands) {
      if (c.hidden) continue;
      transcriptLines.push(`${prompt} ${c.cmd}`);
      try {
        const res = c.run(state, c.cmd);
        if (res && res.out !== undefined) {
          const outLines = Array.isArray(res.out) ? res.out : String(res.out).split('\n');
          for (const line of outLines) {
            transcriptLines.push(line);
          }
        }
      } catch {
        // Stateful or dynamic command — keep the command itself.
      }
    }
    return (
      <figure data-terminal="">
        {title ? <figcaption>{title}</figcaption> : null}
        <pre>
          <code data-lang="bash">{transcriptLines.join('\n')}</code>
        </pre>
      </figure>
    );
  }

  return (
    <div className={`flex min-w-0 flex-col gap-3 ${className}`}>
      <div
        className="ltr overflow-hidden rounded-2xl border border-black/10 bg-[#0d0d11] shadow-lg dark:border-white/10"
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        <div className="flex items-center gap-2 border-b border-white/[0.07] bg-[#16161c] px-3.5 py-2.5">
          <span className="flex gap-1.5">
            <span className="size-[11px] rounded-full bg-[#ff5f57]" />
            <span className="size-[11px] rounded-full bg-[#febc2e]" />
            <span className="size-[11px] rounded-full bg-[#28c840]" />
          </span>
          <span className="flex-1 text-center font-mono text-[11.5px] text-white/45">{title}</span>
          <span className="w-[45px]" />
        </div>
        <div
          ref={bodyRef}
          className="term-dark overflow-y-auto px-4 py-3.5 font-mono text-[13px] leading-[1.65] text-[#e4e4e7]"
          style={{ height }}
        >
          {lines.map((l, i) => (
            <div key={i} className="whitespace-pre-wrap break-words">
              {l.kind === 'cmd' ? (
                <>
                  <span className="select-none text-accent">{prompt} </span>
                  <span dangerouslySetInnerHTML={{ __html: highlightTerminal(l.text) }} />
                </>
              ) : (
                <span
                  className={
                    l.kind === 'err' ? 'text-[#fca5a5]' : l.kind === 'info' ? 'text-white/45' : 'text-[#d4d4d8]'
                  }
                >
                  {l.text || ' '}
                </span>
              )}
            </div>
          ))}
          <form
            className="flex items-center"
            onSubmit={(e) => {
              e.preventDefault();
              if (typing) return;
              execute(input);
              setInput('');
            }}
          >
            <span className="select-none text-accent">{prompt}&nbsp;</span>
            <span className="relative min-w-0 flex-1">
              <input
                ref={inputRef}
                value={input}
                readOnly={typing}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const ni = hIndex < 0 ? history.length - 1 : Math.max(0, hIndex - 1);
                    if (history[ni] !== undefined) {
                      setHIndex(ni);
                      setInput(history[ni]);
                    }
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (hIndex < 0) return;
                    const ni = hIndex + 1;
                    if (ni >= history.length) {
                      setHIndex(-1);
                      setInput('');
                    } else {
                      setHIndex(ni);
                      setInput(history[ni]);
                    }
                  }
                }}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                aria-label="Terminal input"
                placeholder={lines.length === 0 || (lines.length === intro.length && !input) ? 'type a command, or pick one below' : ''}
                className="w-full bg-transparent text-[#fafafa] caret-accent outline-none placeholder:text-white/25"
              />
            </span>
          </form>
        </div>
      </div>
      {suggest && suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[12px] text-ink-3">
            <CornerDownLeft className="size-3.5" /> Try:
          </span>
          {suggestions.map((c) => (
            <button
              key={c.cmd}
              type="button"
              disabled={typing}
              onClick={() => typeOut(c.cmd)}
              className="rounded-lg border border-line-2 bg-surface px-2.5 py-1 font-mono text-[12px] text-ink-2 shadow-xs transition hover:border-accent-line hover:bg-accent-soft hover:text-ink disabled:opacity-50"
            >
              {c.cmd}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function highlightTerminal(cmd: string): string {
  return highlight(cmd, 'bash');
}
