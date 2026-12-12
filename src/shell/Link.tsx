import React from 'react';
import { isExternalRoute, navigate, routeHref, type Route } from '../utils/router';

/** An <a> that navigates inside the app without a page load when it can. */
export function Link({
  to,
  hash,
  children,
  className,
  onClick,
  ...rest
}: {
  to: Route;
  hash?: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'>) {
  const href = routeHref(to) + (hash ? `#${hash}` : '');
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        onClick?.();
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (isExternalRoute(to)) return;
        e.preventDefault();
        navigate(to, { hash });
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
