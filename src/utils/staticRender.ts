import { createContext, useContext } from 'react';

/** True only during build-time static HTML / Markdown rendering in scripts/build-sites.mjs. */
export const StaticRenderContext = createContext(false);

export function useStaticRender(): boolean {
  return useContext(StaticRenderContext);
}
