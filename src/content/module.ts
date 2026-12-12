import type React from 'react';

export interface TopicModule {
  /** Looping, autoplaying hero scene shown on the topic home. */
  Hero: React.ComponentType;
  /** "The whole idea in 60 seconds": a narrated step-through figure. */
  Overview?: React.ComponentType;
  /** Lesson components, lazily loaded, keyed by lesson id (see meta.ts). */
  lessons: Record<string, () => Promise<{ default: React.ComponentType }>>;
}
