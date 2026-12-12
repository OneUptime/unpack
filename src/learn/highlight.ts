// A tiny, dependency-free syntax highlighter. One line at a time, returns safe HTML.
// Good enough for the short snippets in lessons; not a parser.

const KEYWORDS: Record<string, Set<string>> = {
  dockerfile: new Set(
    'FROM RUN CMD COPY ADD WORKDIR ENV EXPOSE ENTRYPOINT USER ARG LABEL VOLUME HEALTHCHECK AS SHELL STOPSIGNAL ONBUILD'.split(' '),
  ),
  bash: new Set('sudo export if then fi for do done in echo cd while case esac exit'.split(' ')),
  sql: new Set(
    'SELECT FROM WHERE AND OR NOT IN IS NULL INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE INDEX ON BEGIN COMMIT ROLLBACK EXPLAIN ANALYZE ORDER BY GROUP LIMIT JOIN LEFT INNER AS DESC ASC CONCURRENTLY PRIMARY KEY REFERENCES VACUUM ISOLATION LEVEL READ COMMITTED REPEATABLE SERIALIZABLE FOR SHOW WITH COUNT SUM AVG HAVING DISTINCT RETURNING UNIQUE DEFAULT ALTER DROP TRANSACTION'.split(
      ' ',
    ),
  ),
  hcl: new Set(
    'resource variable output module provider data locals terraform for_each count lifecycle depends_on true false null each dynamic moved import backend required_providers'.split(' '),
  ),
  promql: new Set(
    'sum by without rate irate increase histogram_quantile avg max min count topk bottomk on ignoring offset absent predict_linear and or unless avg_over_time max_over_time delta deriv label_replace clamp_min quantile'.split(
      ' ',
    ),
  ),
  ts: new Set(
    'const let var function return import from export async await new if else for of in class extends interface type true false null undefined throw try catch default'.split(' '),
  ),
  python: new Set(
    'def return import from async await if else elif for in class with as True False None lambda try except raise pass yield not and or'.split(' '),
  ),
  yaml: new Set('true false null yes no'.split(' ')),
  json: new Set('true false null'.split(' ')),
  http: new Set('GET POST PUT PATCH DELETE HEAD OPTIONS'.split(' ')),
  ini: new Set('true false'.split(' ')),
};

const COMMENT: Record<string, string[]> = {
  dockerfile: ['#'],
  bash: ['#'],
  yaml: ['#'],
  python: ['#'],
  promql: ['#'],
  ini: ['#', ';'],
  hcl: ['#', '//'],
  ts: ['//'],
  sql: ['--'],
  json: [],
  http: [],
};

const ALIASES: Record<string, string> = {
  sh: 'bash',
  shell: 'bash',
  console: 'bash',
  zsh: 'bash',
  js: 'ts',
  javascript: 'ts',
  typescript: 'ts',
  tsx: 'ts',
  py: 'python',
  yml: 'yaml',
  tf: 'hcl',
  terraform: 'hcl',
  postgres: 'sql',
  psql: 'sql',
  docker: 'dockerfile',
  toml: 'ini',
  conf: 'ini',
  patch: 'diff',
  plan: 'diff',
};

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function span(cls: string, s: string): string {
  return `<span class="tok-${cls}">${esc(s)}</span>`;
}

export function normalizeLang(lang: string): string {
  const l = lang.toLowerCase();
  return ALIASES[l] ?? l;
}

/** For diff-style code (git diffs, terraform plan): what kind of change a line is. */
export function diffKind(line: string): 'add' | 'del' | 'chg' | null {
  const m = line.match(/^\s*(-\/\+|\+\/-|[+\-~])(\s|$)/);
  if (!m) return null;
  if (m[1] === '+') return 'add';
  if (m[1] === '-') return 'del';
  return 'chg';
}

export function highlight(line: string, lang: string): string {
  const l = normalizeLang(lang);
  if (l === 'diff') {
    const k = diffKind(line);
    if (k) return span(k, line);
    if (/^\s*(@@|#)/.test(line)) return span('c', line);
    return esc(line);
  }
  if (l === 'text' || l === 'plain' || !(l in COMMENT)) return esc(line);

  const kw = KEYWORDS[l] ?? new Set<string>();
  const comments = COMMENT[l] ?? [];
  let out = '';
  let i = 0;
  let firstWord = true;

  // A "$ " prompt at the start of a shell line.
  if (l === 'bash' && /^\s*\$ /.test(line)) {
    const m = line.match(/^\s*\$ /)![0];
    out += span('c', m);
    i = m.length;
  }

  while (i < line.length) {
    const rest = line.slice(i);
    const prev = i > 0 ? line[i - 1] : ' ';

    // Comments
    const c = comments.find((cs) => rest.startsWith(cs) && (cs !== '#' || /\s/.test(prev) || i === 0));
    if (c) {
      out += span('c', rest);
      break;
    }

    // Strings
    const sm = rest.match(/^("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)/);
    if (sm) {
      const s = sm[0];
      const after = line.slice(i + s.length);
      const isKey = (l === 'json' || l === 'yaml') && /^\s*:/.test(after);
      out += span(isKey ? 'p' : 's', s);
      i += s.length;
      firstWord = false;
      continue;
    }

    // Shell variables and flags
    if (l === 'bash') {
      const vm = rest.match(/^\$\{?[A-Za-z_][\w]*\}?/);
      if (vm) {
        out += span('v', vm[0]);
        i += vm[0].length;
        continue;
      }
      const fm = rest.match(/^--?[A-Za-z][\w-]*/);
      if (fm && /\s/.test(prev)) {
        out += span('p', fm[0]);
        i += fm[0].length;
        continue;
      }
    }

    // PromQL label matchers / durations
    if (l === 'promql') {
      const dm = rest.match(/^\[\d+[smhdwy]\]/);
      if (dm) {
        out += span('n', dm[0]);
        i += dm[0].length;
        continue;
      }
    }

    // Numbers
    const nm = rest.match(/^\d+(?:\.\d+)?(?:ms|s|m|h|d|Mi|Gi|Ki|MB|GB|KB|%)?(?![\w])/);
    if (nm && !/[\w.]/.test(prev)) {
      out += span('n', nm[0]);
      i += nm[0].length;
      firstWord = false;
      continue;
    }

    // Words
    const wm = rest.match(/^[A-Za-z_][\w-]*(?:\.[A-Za-z_][\w-]*)*/);
    if (wm) {
      const w = wm[0];
      const after = line.slice(i + w.length);
      let cls = '';
      const upper = l === 'sql' ? w.toUpperCase() : w;
      if (kw.has(upper)) cls = 'k';
      else if ((l === 'yaml' || l === 'ini') && /^\s*:(\s|$)/.test(after) && line.slice(0, i).trim().replace(/^-\s*/, '') === '')
        cls = 'p';
      else if ((l === 'hcl' || l === 'ini') && /^\s*=(?!=)/.test(after)) cls = 'p';
      else if (/^\s*\(/.test(after)) cls = 'f';
      else if (l === 'bash' && firstWord) cls = 'f';
      else if (l === 'dockerfile' && firstWord && /^[A-Z]+$/.test(w)) cls = 'k';
      out += cls ? span(cls, w) : esc(w);
      i += w.length;
      firstWord = false;
      continue;
    }

    // Anything else, one char at a time
    const ch = line[i];
    if (l === 'bash' && (ch === '|' || ch === ';' || ch === '&')) firstWord = true;
    out += esc(ch);
    i += 1;
  }

  return out;
}
