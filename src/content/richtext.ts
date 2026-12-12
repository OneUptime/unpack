// Course-page text (outcomes, glossary, FAQ) is plain strings where `backticks`
// mark code. Pure string code so the build script can use it too.

export interface RichPart {
  code: boolean;
  text: string;
}

/** "Run `docker ps` to list" → [{ text: "Run " }, { code: true, text: "docker ps" }, { text: " to list" }] */
export function richParts(text: string): RichPart[] {
  return text
    .split('`')
    .map((part, i) => ({ code: i % 2 === 1, text: part }))
    .filter((p) => p.text.length > 0);
}

/** The same text with the backticks removed, for search engines and meta tags. */
export function plainText(text: string): string {
  return text.replace(/`/g, '');
}
