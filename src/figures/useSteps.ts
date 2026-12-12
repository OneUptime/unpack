import { useCallback, useEffect, useRef, useState } from 'react';

export interface StepsOptions {
  /** Start playing automatically (only while visible). */
  autoplay?: boolean;
  /** Loop back to the first step after the last. */
  loop?: boolean;
  /** Milliseconds per step, or a function of the step index. */
  interval?: number | ((step: number) => number);
  /** Whether the figure is currently on screen. Playback pauses off screen. */
  inView?: boolean;
}

export interface StepsApi {
  step: number;
  count: number;
  playing: boolean;
  atEnd: boolean;
  next: () => void;
  prev: () => void;
  go: (n: number) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  restart: () => void;
}

export function useSteps(count: number, opts: StepsOptions = {}): StepsApi {
  const { autoplay = false, loop = false, interval = 3200, inView = true } = opts;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const intervalRef = useRef(interval);
  intervalRef.current = interval;

  const clamp = useCallback((n: number) => Math.max(0, Math.min(count - 1, n)), [count]);

  useEffect(() => {
    if (!playing || !inView || count <= 1) return;
    const ms =
      typeof intervalRef.current === 'function' ? intervalRef.current(step) : intervalRef.current;
    const id = window.setTimeout(() => {
      setStep((s) => {
        if (s >= count - 1) {
          if (loop) return 0;
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, ms);
    return () => window.clearTimeout(id);
  }, [playing, inView, step, count, loop]);

  // Stop at the end when not looping.
  useEffect(() => {
    if (!loop && playing && step >= count - 1) {
      const id = window.setTimeout(() => setPlaying(false), 50);
      return () => window.clearTimeout(id);
    }
  }, [loop, playing, step, count]);

  const next = useCallback(() => {
    setPlaying(false);
    setStep((s) => (s >= count - 1 ? (loop ? 0 : s) : s + 1));
  }, [count, loop]);

  const prev = useCallback(() => {
    setPlaying(false);
    setStep((s) => clamp(s - 1));
  }, [clamp]);

  const go = useCallback(
    (n: number) => {
      setPlaying(false);
      setStep(clamp(n));
    },
    [clamp],
  );

  const play = useCallback(() => {
    setStep((s) => (s >= count - 1 ? 0 : s));
    setPlaying(true);
  }, [count]);

  const pause = useCallback(() => setPlaying(false), []);

  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p) setStep((s) => (s >= count - 1 ? 0 : s));
      return !p;
    });
  }, [count]);

  const restart = useCallback(() => {
    setStep(0);
    setPlaying(true);
  }, []);

  return {
    step,
    count,
    playing,
    atEnd: step >= count - 1,
    next,
    prev,
    go,
    play,
    pause,
    toggle,
    restart,
  };
}

/** Reading-speed-aware interval: longer captions stay on screen longer. */
export function readingInterval(text: string, min = 2600, max = 7000): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(min, Math.min(max, 1400 + words * 230));
}
