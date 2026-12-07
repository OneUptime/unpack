import React from 'react';
import { vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

// Avoid parsing 2,400+ lucide-react icon modules during unit/render tests
vi.mock('lucide-react', () => {
  const IconStub = React.forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>(
    (props, ref) => React.createElement('svg', { ref, 'aria-hidden': 'true', ...props }),
  );
  IconStub.displayName = 'LucideIconStub';
  return new Proxy(
    {},
    {
      has: (_target, prop) => prop !== 'then',
      get: (_target, prop) => {
        if (prop === '__esModule') return true;
        if (prop === 'then') return undefined;
        return IconStub;
      },
      getOwnPropertyDescriptor: (_target, prop) => {
        if (prop === 'then') return undefined;
        return { configurable: true, enumerable: true, value: IconStub };
      },
    },
  );
});

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  disconnect() {}
  observe() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  unobserve() {}
}

class MockResizeObserver implements ResizeObserver {
  disconnect() {}
  observe() {}
  unobserve() {}
}

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: MockIntersectionObserver,
  });
  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    configurable: true,
    value: MockResizeObserver,
  });
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
}
