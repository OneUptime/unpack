import React from 'react';
import {
  Activity,
  Boxes,
  Compass,
  Container,
  Database,
  Eye,
  Flame,
  Layers,
  Network,
  Plug,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { type SiteConfig } from '../data/sites';
import { useTheme } from '../utils/theme';

export function OneUptimeLogo({
  className = 'h-5 w-auto',
  variant,
}: {
  className?: string;
  variant?: 'light' | 'dark';
}) {
  const { theme } = useTheme();
  const effective = variant ?? theme;
  const src =
    effective === 'dark' ? '/brand/oneuptime-logo-dark.svg' : '/brand/oneuptime-logo-light.svg';

  return (
    <img
      src={src}
      alt="OneUptime"
      className={`${className} select-none object-contain`}
      loading="eager"
    />
  );
}

export function UnpackMark({
  accent = '#16a34a',
  className = 'h-8 w-8',
}: {
  accent?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill={accent} fillOpacity="0.13" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="10.25"
        stroke={accent}
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <path
        d="M20 8.5L30.5 14.4V25.6L20 31.5L9.5 25.6V14.4L20 8.5Z"
        stroke={accent}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M20 20L30.5 14.4M20 20L9.5 14.4M20 20V31.5"
        stroke={accent}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="2.6" fill={accent} />
    </svg>
  );
}

export function SiteIcon({
  name,
  className = 'h-4 w-4',
  style,
}: {
  name: SiteConfig['iconName'];
  className?: string;
  style?: React.CSSProperties;
}) {
  const icons = {
    Boxes,
    Container,
    Network,
    Activity,
    Eye,
    ShieldAlert,
    Flame,
    Terminal,
    Layers,
    Database,
    Plug,
    Compass,
  };
  const Icon = icons[name] ?? Compass;
  return <Icon className={className} style={style} />;
}
