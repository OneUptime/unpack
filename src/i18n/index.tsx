import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { type SiteSlug } from '../data/sites';

export type LocaleCode = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ja' | 'zh' | 'ar';

export interface LocaleInfo {
  code: LocaleCode;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALES: LocaleInfo[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', shortLabel: 'EN', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', shortLabel: 'ES', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', shortLabel: 'FR', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', shortLabel: 'DE', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', shortLabel: 'PT', dir: 'ltr' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', shortLabel: 'JA', dir: 'ltr' },
  { code: 'zh', nativeName: '简体中文', englishName: 'Chinese (Simplified)', shortLabel: 'ZH', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', shortLabel: 'AR', dir: 'rtl' },
];

export const LOCALE_MAP: Record<LocaleCode, LocaleInfo> = LOCALES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LocaleCode, LocaleInfo>,
);

const VALID_LOCALES = new Set<string>(LOCALES.map((l) => l.code));

export function detectInitialLocale(): LocaleCode {
  if (typeof window === 'undefined') return 'en';

  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang')?.toLowerCase().split('-')[0];
  if (queryLang && VALID_LOCALES.has(queryLang)) {
    return queryLang as LocaleCode;
  }

  const stored = window.localStorage.getItem('unpack-lang')?.toLowerCase();
  if (stored && VALID_LOCALES.has(stored)) {
    return stored as LocaleCode;
  }

  const browserLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const lang of browserLangs) {
    const base = (lang || '').toLowerCase().split('-')[0];
    if (VALID_LOCALES.has(base)) {
      return base as LocaleCode;
    }
  }

  return 'en';
}

// Dynamic pattern translations for interpolated counters & labels
const DYNAMIC_PATTERNS: Record<
  Exclude<LocaleCode, 'en'>,
  {
    chapter: (n: string) => string;
    readPct: (n: string) => string;
    minRead: (n: string) => string;
    minLabs: (m: string, l: string) => string;
    labsCount: (l: string) => string;
    labsMin: (l: string, m: string) => string;
    stepOf: (a: string, b: string) => string;
    alsoAt: (aliases: string) => string;
    stageElapsed: (s: string, ms: string) => string;
    openSite: (name: string) => string;
    unpacking: (topic: string) => string;
    fullGuide: string;
    guided: string;
    labsOnly: (n: string) => string;
    exploreLabs: (n: string) => string;
    lessonOf: (a: string, b: string) => string;
    lessons: string;
    prevLesson: string;
    nextLesson: string;
    guideComplete: string;
    allLevels: string;
    openLabMode: string;
    allSites: string;
    exploreAll12: string;
    builtBy: string;
    freeGuideBy: string;
    sandboxHint: string;
    pause: string;
    play: string;
  }
> = {
  es: {
    chapter: (n) => `CAPÍTULO ${n}`,
    readPct: (n) => `${n}% leído`,
    minRead: (n) => `${n} min`,
    minLabs: (m, l) => `~${m} min · ${l} laboratorios interactivos`,
    labsCount: (l) => `${l} laboratorios interactivos`,
    labsMin: (l, m) => `${l} laboratorios · ~${m} min`,
    stepOf: (a, b) => `Paso ${a}/${b}`,
    alsoAt: (a) => `También en ${a}`,
    stageElapsed: (s, ms) => `Etapa ${s} · ${ms}ms transcurridos`,
    openSite: (name) => `Abrir ${name}`,
    unpacking: (t) => `Desempaquetando ${t}...`,
    fullGuide: 'Guía completa',
    guided: 'Guiado',
    labsOnly: (n) => `Solo laboratorios (${n})`,
    exploreLabs: (n) => `Explorar ${n} laboratorios`,
    lessonOf: (a, b) => `Lección ${a} de ${b}`,
    lessons: 'Lecciones',
    prevLesson: 'Lección anterior',
    nextLesson: 'Siguiente lección',
    guideComplete: 'Guía completada',
    allLevels: 'Todos los niveles',
    openLabMode: 'Abrir modo laboratorio',
    allSites: 'Todos los sitios',
    exploreAll12: 'Explora los 12 sitios de Unpack',
    builtBy: 'Creado por',
    freeGuideBy: 'Guía interactiva gratuita de',
    sandboxHint: 'Modo interactivo — todos los laboratorios en una vista',
    pause: 'Pausar',
    play: 'Reproducir',
  },
  fr: {
    chapter: (n) => `CHAPITRE ${n}`,
    readPct: (n) => `${n}% lu`,
    minRead: (n) => `${n} min`,
    minLabs: (m, l) => `~${m} min · ${l} ateliers interactifs`,
    labsCount: (l) => `${l} ateliers interactifs`,
    labsMin: (l, m) => `${l} ateliers · ~${m} min`,
    stepOf: (a, b) => `Étape ${a}/${b}`,
    alsoAt: (a) => `Aussi accessible sur ${a}`,
    stageElapsed: (s, ms) => `Étape ${s} · ${ms}ms écoulés`,
    openSite: (name) => `Ouvrir ${name}`,
    unpacking: (t) => `Chargement de ${t}...`,
    fullGuide: 'Guide complet',
    guided: 'Guidé',
    labsOnly: (n) => `Ateliers uniquement (${n})`,
    exploreLabs: (n) => `Explorer les ${n} ateliers`,
    lessonOf: (a, b) => `Leçon ${a} sur ${b}`,
    lessons: 'Leçons',
    prevLesson: 'Leçon précédente',
    nextLesson: 'Leçon suivante',
    guideComplete: 'Guide terminé',
    allLevels: 'Tous les niveaux',
    openLabMode: 'Ouvrir le mode atelier',
    allSites: 'Tous les sites',
    exploreAll12: 'Explorer les 12 sites Unpack',
    builtBy: 'Créé par',
    freeGuideBy: 'Guide interactif gratuit par',
    sandboxHint: 'Mode bac à sable — tous les ateliers sur une page',
    pause: 'Pause',
    play: 'Lire',
  },
  de: {
    chapter: (n) => `KAPITEL ${n}`,
    readPct: (n) => `${n}% gelesen`,
    minRead: (n) => `${n} Min.`,
    minLabs: (m, l) => `~${m} Min. · ${l} interaktive Labs`,
    labsCount: (l) => `${l} interaktive Labs`,
    labsMin: (l, m) => `${l} Labs · ~${m} Min.`,
    stepOf: (a, b) => `Schritt ${a}/${b}`,
    alsoAt: (a) => `Auch erreichbar unter ${a}`,
    stageElapsed: (s, ms) => `Phase ${s} · ${ms}ms vergangen`,
    openSite: (name) => `${name} öffnen`,
    unpacking: (t) => `Lade ${t}...`,
    fullGuide: 'Kompletter Leitfaden',
    guided: 'Geführt',
    labsOnly: (n) => `Nur Labs (${n})`,
    exploreLabs: (n) => `${n} Labs entdecken`,
    lessonOf: (a, b) => `Lektion ${a} von ${b}`,
    lessons: 'Lektionen',
    prevLesson: 'Vorherige Lektion',
    nextLesson: 'Nächste Lektion',
    guideComplete: 'Leitfaden abgeschlossen',
    allLevels: 'Alle Stufen',
    openLabMode: 'Interaktiven Lab-Modus öffnen',
    allSites: 'Alle Websites',
    exploreAll12: 'Alle 12 Unpack-Websites entdecken',
    builtBy: 'Entwickelt von',
    freeGuideBy: 'Kostenloser interaktiver Leitfaden von',
    sandboxHint: 'Interaktiver Sandbox-Modus — alle Labs auf einen Blick',
    pause: 'Pause',
    play: 'Abspielen',
  },
  pt: {
    chapter: (n) => `CAPÍTULO ${n}`,
    readPct: (n) => `${n}% lido`,
    minRead: (n) => `${n} min`,
    minLabs: (m, l) => `~${m} min · ${l} laboratórios interativos`,
    labsCount: (l) => `${l} laboratórios interativos`,
    labsMin: (l, m) => `${l} laboratórios · ~${m} min`,
    stepOf: (a, b) => `Etapa ${a}/${b}`,
    alsoAt: (a) => `Também acessível em ${a}`,
    stageElapsed: (s, ms) => `Etapa ${s} · ${ms}ms decorridos`,
    openSite: (name) => `Abrir ${name}`,
    unpacking: (t) => `Carregando ${t}...`,
    fullGuide: 'Guia completo',
    guided: 'Guiado',
    labsOnly: (n) => `Somente laboratórios (${n})`,
    exploreLabs: (n) => `Explorar ${n} laboratórios`,
    lessonOf: (a, b) => `Lição ${a} de ${b}`,
    lessons: 'Lições',
    prevLesson: 'Lição anterior',
    nextLesson: 'Próxima lição',
    guideComplete: 'Guia concluído',
    allLevels: 'Todos os níveis',
    openLabMode: 'Abrir modo laboratório',
    allSites: 'Todos os sites',
    exploreAll12: 'Explore todos os 12 sites Unpack',
    builtBy: 'Criado por',
    freeGuideBy: 'Guia interativo gratuito por',
    sandboxHint: 'Modo interativo — todos os laboratórios em uma tela',
    pause: 'Pausar',
    play: 'Reproduzir',
  },
  ja: {
    chapter: (n) => `第 ${n} 章`,
    readPct: (n) => `${n}% 読了`,
    minRead: (n) => `約${n}分`,
    minLabs: (m, l) => `約${m}分・${l}個のインタラクティブラボ`,
    labsCount: (l) => `${l}個のインタラクティブラボ`,
    labsMin: (l, m) => `${l}個のラボ・約${m}分`,
    stepOf: (a, b) => `ステップ ${a}/${b}`,
    alsoAt: (a) => `${a} からもアクセス可能`,
    stageElapsed: (s, ms) => `ステージ ${s} · ${ms}ms 経過`,
    openSite: (name) => `${name} を開く`,
    unpacking: (t) => `${t} を読み込み中...`,
    fullGuide: '完全ガイド',
    guided: 'ガイド学習',
    labsOnly: (n) => `ラボのみ (${n})`,
    exploreLabs: (n) => `${n}個のラボを体験`,
    lessonOf: (a, b) => `レッスン ${a} / ${b}`,
    lessons: 'レッスン一覧',
    prevLesson: '前のレッスン',
    nextLesson: '次のレッスン',
    guideComplete: 'ガイド完了',
    allLevels: 'すべてのレベル',
    openLabMode: 'ラボモードを開く',
    allSites: 'すべてのサイト',
    exploreAll12: '全12の Unpack サイトを見る',
    builtBy: '制作',
    freeGuideBy: '無料インタラクティブガイド：',
    sandboxHint: 'インタラクティブモード — 全ラボをまとめて表示',
    pause: '一時停止',
    play: '再生',
  },
  zh: {
    chapter: (n) => `第 ${n} 章`,
    readPct: (n) => `已读 ${n}%`,
    minRead: (n) => `${n} 分钟`,
    minLabs: (m, l) => `约 ${m} 分钟 · ${l} 个互动实验`,
    labsCount: (l) => `${l} 个互动实验`,
    labsMin: (l, m) => `${l} 个互动实验 · 约 ${m} 分钟`,
    stepOf: (a, b) => `步骤 ${a}/${b}`,
    alsoAt: (a) => `也可访问 ${a}`,
    stageElapsed: (s, ms) => `阶段 ${s} · 已耗时 ${ms}ms`,
    openSite: (name) => `打开 ${name}`,
    unpacking: (t) => `正在加载 ${t}...`,
    fullGuide: '完整指南',
    guided: '分步学习',
    labsOnly: (n) => `仅查看实验 (${n})`,
    exploreLabs: (n) => `体验全部 ${n} 个实验`,
    lessonOf: (a, b) => `第 ${a} / ${b} 课`,
    lessons: '课程目录',
    prevLesson: '上一课',
    nextLesson: '下一课',
    guideComplete: '全部完成',
    allLevels: '全部难度',
    openLabMode: '进入互动实验模式',
    allSites: '所有站点',
    exploreAll12: '探索全部 12 个 Unpack 站点',
    builtBy: '由以下团队打造',
    freeGuideBy: '免费互动可视化指南，出品方：',
    sandboxHint: '互动沙盒模式 — 一屏体验所有实验',
    pause: '暂停',
    play: '播放',
  },
  ar: {
    chapter: (n) => `الفصل ${n}`,
    readPct: (n) => `تمت قراءة ${n}%`,
    minRead: (n) => `${n} د`,
    minLabs: (m, l) => `~${m} دقيقة · ${l} مختبرات تفاعلية`,
    labsCount: (l) => `${l} مختبرات تفاعلية`,
    labsMin: (l, m) => `${l} مختبرات · ~${m} دقيقة`,
    stepOf: (a, b) => `خطوة ${a}/${b}`,
    alsoAt: (a) => `متاح أيضاً عبر ${a}`,
    stageElapsed: (s, ms) => `المرحلة ${s} · مضى ${ms}ms`,
    openSite: (name) => `فتح ${name}`,
    unpacking: (t) => `جارٍ تحميل ${t}...`,
    fullGuide: 'الدليل الكامل',
    guided: 'تعلم خطوة بخطوة',
    labsOnly: (n) => `المختبرات فقط (${n})`,
    exploreLabs: (n) => `استكشف ${n} مختبرات`,
    lessonOf: (a, b) => `الدرس ${a} من ${b}`,
    lessons: 'الدروس',
    prevLesson: 'الدرس السابق',
    nextLesson: 'الدرس التالي',
    guideComplete: 'اكتمل الدليل',
    allLevels: 'جميع المستويات',
    openLabMode: 'فتح وضع المختبرات',
    allSites: 'جميع المواقع',
    exploreAll12: 'استكشف جميع مواقع Unpack الـ 12',
    builtBy: 'من تطوير',
    freeGuideBy: 'دليل تفاعلي مجاني من',
    sandboxHint: 'وضع المختبر التفاعلي — جميع المختبرات في عرض واحد',
    pause: 'إيقاف مؤقت',
    play: 'تشغيل',
  },
};

function translateDynamicPattern(text: string, locale: LocaleCode): string | null {
  if (locale === 'en') return null;
  const p = DYNAMIC_PATTERNS[locale];

  if (text === 'Full Guide') return p.fullGuide;
  if (text === 'Guided') return p.guided;
  if (text === 'Lessons') return p.lessons;
  if (text === 'Previous Lesson') return p.prevLesson;
  if (text === 'Next Lesson') return p.nextLesson;
  if (text === 'Guide Complete') return p.guideComplete;
  if (text === 'All Levels') return p.allLevels;
  if (text === 'Open Interactive Lab Mode') return p.openLabMode;
  if (text === 'All Sites' || text === 'Sites') return p.allSites;
  if (text === 'Explore all 12 Unpack sites') return p.exploreAll12;
  if (text === 'Built by') return p.builtBy;
  if (text === 'Free interactive guide by') return p.freeGuideBy;
  if (text === 'Interactive sandbox mode — all labs in one view') return p.sandboxHint;
  if (text === 'Pause') return p.pause;
  if (text === 'Play') return p.play;
  if (text === 'Unpack' && locale === 'ar') return 'استكشف';

  let m: RegExpMatchArray | null;
  if ((m = text.match(/^Labs Only\s*\((\d+)\)$/))) return p.labsOnly(m[1]);
  if ((m = text.match(/^Explore\s+(\d+)\s+Labs$/))) return p.exploreLabs(m[1]);
  if ((m = text.match(/^Lesson\s+(\d+)\s+of\s+(\d+)$/))) return p.lessonOf(m[1], m[2]);
  if ((m = text.match(/^CHAPTER\s+(\d+)$/))) return p.chapter(m[1]);
  if ((m = text.match(/^(\d+)%\s+read$/))) return p.readPct(m[1]);
  if ((m = text.match(/^(\d+)\s+min(?:\s+read)?$/))) return p.minRead(m[1]);
  if ((m = text.match(/^~(\d+)\s+min\s*·\s*(\d+)\s+Interactive Labs$/i))) return p.minLabs(m[1], m[2]);
  if ((m = text.match(/^(\d+)\s+interactive labs$/i))) return p.labsCount(m[1]);
  if ((m = text.match(/^(\d+)\s+interactive labs\s*·\s*~(\d+)\s+min$/i))) return p.labsMin(m[1], m[2]);
  if ((m = text.match(/^Step\s+(\d+)\/(\d+)$/))) return p.stepOf(m[1], m[2]);
  if ((m = text.match(/^·?\s*Also reachable at\s+(.+)$/))) return p.alsoAt(m[1]);
  if ((m = text.match(/^Stage\s+(\d+)\s*·\s*(\d+)ms elapsed$/))) return p.stageElapsed(m[1], m[2]);
  if ((m = text.match(/^Open\s+(Unpack\w+)$/))) return p.openSite(m[1]);
  if ((m = text.match(/^Unpacking\s+(.+)\.\.\.$/))) return p.unpacking(m[1]);

  return null;
}

const bundleCache = new Map<string, Record<string, string>>();

async function loadBundle(locale: LocaleCode, name: string): Promise<Record<string, string>> {
  if (locale === 'en') return {};
  const key = `${locale}/${name}`;
  const cached = bundleCache.get(key);
  if (cached) return cached;

  try {
    const res = await fetch(`/i18n/${locale}/${name}.json`, { cache: 'force-cache' });
    if (!res.ok) return {};
    const json = (await res.json()) as Record<string, string>;
    bundleCache.set(key, json);
    return json;
  } catch {
    return {};
  }
}

interface I18nContextValue {
  locale: LocaleCode;
  localeInfo: LocaleInfo;
  isLoading: boolean;
  setLocale: (next: LocaleCode) => void;
  t: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  localeInfo: LOCALE_MAP.en,
  isLoading: false,
  setLocale: () => {},
  t: (text) => text,
});

function isExcludedNode(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    const tag = cur.tagName;
    if (tag === 'CODE' || tag === 'PRE' || tag === 'SCRIPT' || tag === 'STYLE') {
      return true;
    }
    if (cur.getAttribute('data-no-translate') === 'true') {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

export function I18nProvider({
  siteSlug,
  children,
}: {
  siteSlug: SiteSlug;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => detectInitialLocale());
  const [dict, setDict] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const originalsRef = useRef(new WeakMap<Text, string>());
  const lastWrittenRef = useRef(new WeakMap<Text, string>());
  const attrOriginalsRef = useRef(new WeakMap<Element, Record<string, string>>());
  const isApplyingRef = useRef(false);

  const localeInfo = LOCALE_MAP[locale];

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('unpack-lang', next);
      const url = new URL(window.location.href);
      if (next === 'en') {
        url.searchParams.delete('lang');
      } else {
        url.searchParams.set('lang', next);
      }
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }, []);

  // Sync <html lang dir>
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeInfo.dir;
  }, [locale, localeInfo.dir]);

  // Load shell + active site translation bundles
  useEffect(() => {
    let cancelled = false;
    if (locale === 'en') {
      setDict({});
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    Promise.all([loadBundle(locale, 'shell'), loadBundle(locale, siteSlug)]).then(
      ([shellDict, siteDict]) => {
        if (cancelled) return;
        setDict({ ...shellDict, ...siteDict });
        setIsLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [locale, siteSlug]);

  const t = useCallback(
    (raw: string): string => {
      if (locale === 'en' || !raw) return raw;
      const normalized = raw.replace(/\s+/g, ' ').trim();
      if (!normalized) return raw;
      const direct = dict[normalized];
      if (direct) return direct;
      const dynamic = translateDynamicPattern(normalized, locale);
      if (dynamic) return dynamic;
      return raw;
    },
    [locale, dict],
  );

  // Safe, React-compatible DOM text-node bridge for all 12 sites & 60+ labs
  useEffect(() => {
    const rootEl = document.getElementById('root');
    if (!rootEl) return;

    const originals = originalsRef.current;
    const lastWritten = lastWrittenRef.current;
    const attrOriginals = attrOriginalsRef.current;

    const translateTextNode = (node: Text) => {
      const parent = node.parentElement;
      if (!parent || isExcludedNode(parent)) return;

      const currentVal = node.nodeValue ?? '';
      if (!currentVal.trim()) return;

      // Capture canonical English original whenever React creates or updates a text node
      let orig = originals.get(node);
      if (orig === undefined) {
        orig = currentVal;
        originals.set(node, orig);
      } else {
        const written = lastWritten.get(node);
        // React updated this text node to a new dynamic value!
        if (written !== undefined && currentVal !== written && currentVal !== orig) {
          orig = currentVal;
          originals.set(node, orig);
        }
      }

      if (locale === 'en') {
        if (currentVal !== orig) {
          node.nodeValue = orig;
          lastWritten.set(node, orig);
        }
        return;
      }

      const leadMatch = orig.match(/^\s*/);
      const trailMatch = orig.match(/\s*$/);
      const lead = leadMatch ? leadMatch[0] : '';
      const trail = trailMatch ? trailMatch[0] : '';
      const normalized = orig.replace(/\s+/g, ' ').trim();
      if (!normalized) return;

      const translated = dict[normalized] ?? translateDynamicPattern(normalized, locale);
      const nextVal = translated ? `${lead}${translated}${trail}` : orig;

      if (node.nodeValue !== nextVal) {
        node.nodeValue = nextVal;
      }
      lastWritten.set(node, nextVal);
    };

    const translateElementAttrs = (el: Element) => {
      if (isExcludedNode(el)) return;
      for (const attr of ['placeholder', 'title'] as const) {
        const cur = el.getAttribute(attr);
        if (!cur) continue;
        let saved = attrOriginals.get(el);
        if (!saved) {
          saved = {};
          attrOriginals.set(el, saved);
        }
        if (saved[attr] === undefined) {
          saved[attr] = cur;
        }
        const orig = saved[attr];
        if (locale === 'en') {
          if (cur !== orig) el.setAttribute(attr, orig);
        } else {
          const normalized = orig.replace(/\s+/g, ' ').trim();
          const translated = dict[normalized] ?? translateDynamicPattern(normalized, locale);
          const nextVal = translated ?? orig;
          if (cur !== nextVal) el.setAttribute(attr, nextVal);
        }
      }
    };

    const applyTree = (target: Node) => {
      isApplyingRef.current = true;
      try {
        if (target.nodeType === Node.TEXT_NODE) {
          translateTextNode(target as Text);
          return;
        }
        if (target.nodeType === Node.ELEMENT_NODE) {
          translateElementAttrs(target as Element);
        }
        const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        let n: Node | null;
        while ((n = walker.nextNode())) {
          translateTextNode(n as Text);
        }
        if (target instanceof Element) {
          target.querySelectorAll('input[placeholder], [title]').forEach(translateElementAttrs);
        }
      } finally {
        isApplyingRef.current = false;
      }
    };

    applyTree(rootEl);

    // Only observe DOM mutations while a non-English locale is active
    if (locale === 'en') return;

    let rafId: number | null = null;
    const pendingNodes = new Set<Node>();

    const flush = () => {
      rafId = null;
      const batch = Array.from(pendingNodes);
      pendingNodes.clear();
      for (const n of batch) {
        if (n.isConnected) applyTree(n);
      }
    };

    const observer = new MutationObserver((mutations) => {
      if (isApplyingRef.current) return;
      for (const mut of mutations) {
        if (mut.type === 'characterData') {
          pendingNodes.add(mut.target);
        } else if (mut.type === 'childList') {
          for (const added of mut.addedNodes) {
            pendingNodes.add(added);
          }
        }
      }
      if (pendingNodes.size > 0 && rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    });

    observer.observe(rootEl, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [locale, dict, siteSlug]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, localeInfo, isLoading, setLocale, t }),
    [locale, localeInfo, isLoading, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
