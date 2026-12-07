import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, beforeEach } from 'vitest';
import { LOCALES, LOCALE_MAP, detectInitialLocale } from '../src/i18n';
import { SITE_LIST } from '../src/data/sites';

const I18N_DIR = path.resolve(process.cwd(), 'public/i18n');

describe('Multi-language localization bundles & detection', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('defines 8 supported locales with Arabic marked as RTL', () => {
    expect(LOCALES).toHaveLength(8);
    expect(LOCALES.map((l) => l.code)).toEqual(['en', 'es', 'fr', 'de', 'pt', 'ja', 'zh', 'ar']);
    expect(LOCALE_MAP.ar.dir).toBe('rtl');
    expect(LOCALE_MAP.en.dir).toBe('ltr');
    expect(LOCALE_MAP.ja.dir).toBe('ltr');
  });

  it('detects locale from ?lang= query param before localStorage', () => {
    window.localStorage.setItem('unpack-lang', 'fr');
    window.history.replaceState({}, '', '/docker?lang=de');
    expect(detectInitialLocale()).toBe('de');

    window.history.replaceState({}, '', '/docker');
    expect(detectInitialLocale()).toBe('fr');
  });

  it('ships valid, non-empty JSON translation bundles for all 7 non-English locales × all 12 sites + shell', () => {
    const nonEnLocales = LOCALES.filter((l) => l.code !== 'en').map((l) => l.code);
    const bundleNames = ['shell', ...SITE_LIST.map((s) => s.slug)];

    for (const lang of nonEnLocales) {
      for (const name of bundleNames) {
        const filePath = path.join(I18N_DIR, lang, `${name}.json`);
        expect(fs.existsSync(filePath), `Missing i18n file: ${lang}/${name}.json`).toBe(true);

        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Record<string, string>;
        expect(typeof parsed).toBe('object');
        const entries = Object.entries(parsed);

        // Hub has ~11 strings, all other sites have hundreds
        const minEntries = name === 'hub' ? 5 : name === 'shell' ? 100 : 200;
        expect(
          entries.length,
          `Expected >= ${minEntries} translations in ${lang}/${name}.json, found ${entries.length}`,
        ).toBeGreaterThanOrEqual(minEntries);

        for (const [k, v] of entries) {
          expect(typeof k).toBe('string');
          expect(typeof v).toBe('string');
          expect(v.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
