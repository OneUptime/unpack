import React from 'react';
import {
  Container,
  Database,
  Flame,
  Layers,
  LifeBuoy,
  Network,
  PackageOpen,
  Plug,
  ShipWheel,
  Telescope,
  Terminal,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';
import type { SiteIconName, SiteSlug } from '../data/sites';
import { useTheme } from '../utils/theme';
import { oneUptimeHome, type OneUptimePlacement } from './oneuptime';

export const SITE_ICONS: Record<SiteIconName, LucideIcon> = {
  PackageOpen,
  Terminal,
  Network,
  Container,
  ShipWheel,
  Layers,
  Database,
  Waypoints,
  Flame,
  Telescope,
  LifeBuoy,
  Plug,
};

export function SiteIcon({ name, className = 'size-4' }: { name: SiteIconName; className?: string }) {
  const Icon = SITE_ICONS[name] ?? PackageOpen;
  return <Icon className={className} />;
}

/** The Unpack mark: three tiles in place, one lifted out of the box. */
export function UnpackMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="3.5" y="12.5" width="8.5" height="8.5" rx="2.3" fill="currentColor" />
      <rect x="3.5" y="22.5" width="8.5" height="8.5" rx="2.3" fill="currentColor" opacity="0.55" />
      <rect x="13.5" y="22.5" width="8.5" height="8.5" rx="2.3" fill="currentColor" />
      <rect
        x="17"
        y="5"
        width="10"
        height="10"
        rx="2.6"
        fill="var(--accent)"
        transform="rotate(14 22 10)"
      />
    </svg>
  );
}

/** "unpack/docker". Pass the text size in className (default 19px). */
export function Wordmark({ topic, className = 'text-[19px]' }: { topic?: string; className?: string }) {
  return (
    <span className={`inline-flex min-w-0 items-baseline font-[720] leading-none tracking-[-0.045em] ${className}`}>
      <span className="text-ink">unpack</span>
      {topic && <span className="truncate font-[560] text-accent-ink">/{topic}</span>}
    </span>
  );
}

export function OneUptimeLogo({ className = 'h-5 w-auto', alt = 'OneUptime' }: { className?: string; alt?: string }) {
  const { theme } = useTheme();
  const src = theme === 'dark' ? '/brand/oneuptime-logo-dark.svg' : '/brand/oneuptime-logo-light.svg';
  return (
    <img
      src={src}
      alt={alt}
      width={500}
      height={100}
      draggable={false}
      className={`${className} select-none object-contain`}
    />
  );
}

/**
 * “by OneUptime”: who makes Unpack, linked to oneuptime.com with UTM tags
 * for the current site (utm_source=unpack-docker and so on).
 */
export function ByOneUptime({
  site,
  placement = 'header',
  className = '',
  logoClassName = 'h-[15px] w-auto',
}: {
  site: SiteSlug;
  placement?: OneUptimePlacement;
  className?: string;
  logoClassName?: string;
}) {
  return (
    <a
      href={oneUptimeHome(site, placement)}
      target="_blank"
      rel="noopener"
      title="Unpack is made by OneUptime, the open-source observability platform"
      className={`group inline-flex shrink-0 items-center gap-[0.4em] whitespace-nowrap rounded-md text-ink-3 transition hover:text-ink ${className}`}
    >
      <span className="font-medium">by</span>
      <OneUptimeLogo className={`${logoClassName} opacity-90 transition group-hover:opacity-100`} />
    </a>
  );
}

export function GitHubMark({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}
