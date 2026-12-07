import React from 'react';
import { type SiteSlug } from './sites';

export type HeroStyle = 'gallery' | 'editorial' | 'monograph';

export interface SiteVisualIdentity {
  /** Distinct sunlit paper background in Light Mode so every domain feels like its own publication */
  canvasLight: string;
  paperLight: string;
  stageLight: string;
  /** Distinct tailored dark canvas */
  canvasDark: string;
  paperDark: string;
  stageDark: string;
  /** Distinct heading typography family */
  headingFont: string;
  headingWeight: string;
  /** Distinct layout feel for the hero */
  heroStyle: HeroStyle;
  /** Subtle edition label unique to this standalone website */
  editionLabel: string;
  /** Short 1-line plain-English promise */
  simpleHook: string;
  /** Soft poster card tint on unpackdev.com */
  posterBgLight: string;
  posterBgDark: string;
  /** Subtle backdrop pattern */
  backdrop: 'clean' | 'blueprint' | 'dots';
}

export const SITE_IDENTITIES: Record<SiteSlug, SiteVisualIdentity> = {
  hub: {
    canvasLight: '#faf8f4',
    paperLight: '#f3efe7',
    stageLight: '#ffffff',
    canvasDark: '#0b0c0f',
    paperDark: '#12141a',
    stageDark: '#151820',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'gallery',
    editionLabel: 'Interactive Visual Library',
    simpleHook: 'Eleven standalone visual guides to the systems that run the internet.',
    posterBgLight: '#f4f0e6',
    posterBgDark: '#171a20',
    backdrop: 'clean',
  },
  docker: {
    canvasLight: '#f5f9fc',
    paperLight: '#eaf3f9',
    stageLight: '#ffffff',
    canvasDark: '#090e14',
    paperDark: '#0f1722',
    stageDark: '#121b27',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'editorial',
    editionLabel: 'Shipping & Container Field Guide',
    simpleHook: 'See why containers share one kernel instead of carrying a whole computer inside every app.',
    posterBgLight: '#e8f4fc',
    posterBgDark: '#0f1d2c',
    backdrop: 'blueprint',
  },
  kubernetes: {
    canvasLight: '#f7f7fd',
    paperLight: '#eeeffa',
    stageLight: '#ffffff',
    canvasDark: '#0a0b14',
    paperDark: '#121424',
    stageDark: '#15182b',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'gallery',
    editionLabel: 'Self-Healing Systems Handbook',
    simpleHook: 'See how Kubernetes keeps your apps alive, balanced, and automatically repaired.',
    posterBgLight: '#eceefe',
    posterBgDark: '#15172d',
    backdrop: 'dots',
  },
  networking: {
    canvasLight: '#f4faf7',
    paperLight: '#e8f4ee',
    stageLight: '#ffffff',
    canvasDark: '#08100d',
    paperDark: '#0f1b16',
    stageDark: '#12211b',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'monograph',
    editionLabel: 'An Illustrated Atlas of the Internet',
    simpleHook: 'Follow one click from your laptop through DNS, TCP, and encryption to a server and back.',
    posterBgLight: '#e6f6ef',
    posterBgDark: '#0e221b',
    backdrop: 'clean',
  },
  opentelemetry: {
    canvasLight: '#faf7fe',
    paperLight: '#f1eafc',
    stageLight: '#ffffff',
    canvasDark: '#0d0a15',
    paperDark: '#161124',
    stageDark: '#1a142a',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'gallery',
    editionLabel: 'Telemetry Spectrum Guide',
    simpleHook: 'See how one open standard turns raw app activity into traces, metrics, and logs.',
    posterBgLight: '#f2ebfe',
    posterBgDark: '#1c1430',
    backdrop: 'clean',
  },
  observability: {
    canvasLight: '#f9f8fc',
    paperLight: '#f0eef8',
    stageLight: '#ffffff',
    canvasDark: '#0b0a12',
    paperDark: '#141220',
    stageDark: '#181626',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'editorial',
    editionLabel: 'Seeing Inside Running Software',
    simpleHook: 'Move past red warning lights to understand why something broke in seconds.',
    posterBgLight: '#efeafd',
    posterBgDark: '#1a152e',
    backdrop: 'dots',
  },
  sre: {
    canvasLight: '#fcf8f7',
    paperLight: '#f7eceb',
    stageLight: '#ffffff',
    canvasDark: '#110a0c',
    paperDark: '#1b1114',
    stageDark: '#211418',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'monograph',
    editionLabel: 'The Reliability Ledger',
    simpleHook: 'Balance shipping fast with staying reliable using error budgets, SLOs, and calm response.',
    posterBgLight: '#fdecee',
    posterBgDark: '#281319',
    backdrop: 'clean',
  },
  prometheus: {
    canvasLight: '#fdf9f5',
    paperLight: '#f7ede3',
    stageLight: '#ffffff',
    canvasDark: '#110d09',
    paperDark: '#1c150f',
    stageDark: '#211912',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'editorial',
    editionLabel: 'Time-Series Metrics Lab',
    simpleHook: 'Watch how Prometheus collects live numbers on a beat and turns them into clear charts.',
    posterBgLight: '#feefe4',
    posterBgDark: '#291a0f',
    backdrop: 'dots',
  },
  linux: {
    canvasLight: '#fbf9f2',
    paperLight: '#f3eee0',
    stageLight: '#ffffff',
    canvasDark: '#0f0e0a',
    paperDark: '#191710',
    stageDark: '#1e1c14',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'monograph',
    editionLabel: 'Operating System Monograph',
    simpleHook: 'Peek behind the curtain at how the Linux kernel manages processes, memory, and files.',
    posterBgLight: '#fbf2dc',
    posterBgDark: '#251e0f',
    backdrop: 'blueprint',
  },
  terraform: {
    canvasLight: '#faf7fc',
    paperLight: '#f1eaf7',
    stageLight: '#ffffff',
    canvasDark: '#0d0a13',
    paperDark: '#161120',
    stageDark: '#1b1527',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'editorial',
    editionLabel: 'Cloud Blueprinting Manual',
    simpleHook: 'Describe your cloud in plain text and let Terraform build and heal it automatically.',
    posterBgLight: '#f3eafc',
    posterBgDark: '#1e142c',
    backdrop: 'blueprint',
  },
  postgres: {
    canvasLight: '#f6f8fc',
    paperLight: '#ebf0f9',
    stageLight: '#ffffff',
    canvasDark: '#090c14',
    paperDark: '#101624',
    stageDark: '#141b2c',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'monograph',
    editionLabel: 'An Illustrated Book of PostgreSQL',
    simpleHook: 'See how Postgres finds one row in a million in under a millisecond and never loses data.',
    posterBgLight: '#e8effd',
    posterBgDark: '#101a30',
    backdrop: 'clean',
  },
  mcp: {
    canvasLight: '#f4faf9',
    paperLight: '#e7f4f2',
    stageLight: '#ffffff',
    canvasDark: '#081010',
    paperDark: '#0f1c1c',
    stageDark: '#122222',
    headingFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    headingWeight: '700',
    heroStyle: 'gallery',
    editionLabel: 'The Universal AI Connector Spec',
    simpleHook: 'Understand Model Context Protocol — the one universal plug connecting AI apps to your tools.',
    posterBgLight: '#e5f7f5',
    posterBgDark: '#0e2322',
    backdrop: 'clean',
  },
};

/**
 * Bespoke iconic minimalist artwork for each site's collectible poster card on unpackdev.com
 */
export function SitePosterArtwork({
  slug,
  accent,
  isDark,
}: {
  slug: SiteSlug;
  accent: string;
  isDark: boolean;
}) {
  const ink = isDark ? '#f4f4f5' : '#141416';
  const soft = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,20,22,0.1)';
  const card = isDark ? '#151821' : '#ffffff';

  switch (slug) {
    case 'docker':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          {/* 3 neat containers stacked on 1 shared hull */}
          <rect x="40" y="34" width="44" height="30" rx="6" fill={card} stroke={accent} strokeWidth="2.2" />
          <rect x="98" y="34" width="44" height="30" rx="6" fill={card} stroke={accent} strokeWidth="2.2" />
          <rect x="156" y="34" width="44" height="30" rx="6" fill={card} stroke={accent} strokeWidth="2.2" />
          <path d="M28 76 H212 L198 96 H42 Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'kubernetes':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <circle cx="120" cy="60" r="40" fill="none" stroke={soft} strokeWidth="2" strokeDasharray="5 5" />
          <circle cx="120" cy="24" r="10" fill={accent} />
          <circle cx="84" cy="80" r="10" fill={card} stroke={accent} strokeWidth="2.4" />
          <circle cx="156" cy="80" r="10" fill={card} stroke={accent} strokeWidth="2.4" />
          <circle cx="120" cy="60" r="6" fill={ink} fillOpacity="0.25" />
        </svg>
      );
    case 'networking':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <path d="M36 68 Q120 20 204 68" fill="none" stroke={accent} strokeWidth="2.4" />
          <circle cx="36" cy="68" r="10" fill={card} stroke={ink} strokeWidth="2" />
          <circle cx="120" cy="44" r="7" fill={accent} />
          <circle cx="204" cy="68" r="10" fill={card} stroke={accent} strokeWidth="2.4" />
        </svg>
      );
    case 'opentelemetry':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <line x1="28" y1="60" x2="95" y2="60" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="120,24 88,92 152,92" fill={card} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="142" y1="54" x2="210" y2="38" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="146" y1="64" x2="210" y2="64" stroke="#0ea5e9" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="148" y1="74" x2="210" y2="90" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'observability':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <path d="M36 60 Q120 12 204 60 Q120 108 36 60 Z" fill={card} stroke={accent} strokeWidth="2.4" />
          <circle cx="120" cy="60" r="18" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2.2" />
          <circle cx="120" cy="60" r="6" fill={accent} />
        </svg>
      );
    case 'sre':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect x="76" y="22" width="88" height="76" rx="14" fill={card} stroke={soft} strokeWidth="2.2" />
          <rect x="82" y="46" width="76" height="46" rx="9" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" />
          <line x1="82" y1="46" x2="158" y2="46" stroke={accent} strokeWidth="2.5" />
        </svg>
      );
    case 'prometheus':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <path
            d="M28 84 L68 78 L98 82 L124 38 L150 66 L184 52 L212 46"
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="212" cy="46" r="6" fill={accent} />
        </svg>
      );
    case 'linux':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect x="52" y="24" width="136" height="24" rx="7" fill={card} stroke={soft} strokeWidth="2" />
          <line x1="36" y1="60" x2="204" y2="60" stroke={accent} strokeWidth="2.2" strokeDasharray="6 5" />
          <rect x="52" y="72" width="136" height="26" rx="7" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2.2" />
        </svg>
      );
    case 'terraform':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <line x1="64" y1="60" x2="120" y2="38" stroke={soft} strokeWidth="2" />
          <line x1="64" y1="60" x2="120" y2="82" stroke={soft} strokeWidth="2" />
          <line x1="120" y1="38" x2="176" y2="60" stroke={accent} strokeWidth="2.2" />
          <line x1="120" y1="82" x2="176" y2="60" stroke={accent} strokeWidth="2.2" />
          <rect x="44" y="48" width="36" height="24" rx="6" fill={card} stroke={ink} strokeWidth="2" />
          <rect x="102" y="26" width="36" height="24" rx="6" fill={card} stroke={accent} strokeWidth="2.2" />
          <rect x="102" y="70" width="36" height="24" rx="6" fill={card} stroke={accent} strokeWidth="2.2" />
          <rect x="160" y="48" width="36" height="24" rx="6" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2.2" />
        </svg>
      );
    case 'postgres':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <line x1="120" y1="36" x2="80" y2="66" stroke={soft} strokeWidth="2" />
          <line x1="120" y1="36" x2="160" y2="66" stroke={accent} strokeWidth="2.4" />
          <line x1="160" y1="66" x2="180" y2="92" stroke={accent} strokeWidth="2.4" />
          <rect x="96" y="20" width="48" height="20" rx="6" fill={card} stroke={accent} strokeWidth="2.2" />
          <rect x="56" y="58" width="44" height="18" rx="5" fill={card} stroke={soft} strokeWidth="1.8" />
          <rect x="140" y="58" width="44" height="18" rx="5" fill={card} stroke={accent} strokeWidth="2.2" />
          <circle cx="180" cy="94" r="7" fill={accent} />
        </svg>
      );
    case 'mcp':
    default:
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <line x1="48" y1="60" x2="102" y2="60" stroke={accent} strokeWidth="2.6" />
          <line x1="138" y1="60" x2="192" y2="36" stroke={accent} strokeWidth="2.2" />
          <line x1="138" y1="60" x2="192" y2="60" stroke={accent} strokeWidth="2.2" />
          <line x1="138" y1="60" x2="192" y2="84" stroke={accent} strokeWidth="2.2" />
          <circle cx="44" cy="60" r="12" fill={card} stroke={ink} strokeWidth="2" />
          <rect x="100" y="42" width="40" height="36" rx="10" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2.4" />
          <circle cx="196" cy="36" r="7" fill={card} stroke={accent} strokeWidth="2" />
          <circle cx="196" cy="60" r="7" fill={accent} />
          <circle cx="196" cy="84" r="7" fill={card} stroke={accent} strokeWidth="2" />
        </svg>
      );
  }
}
