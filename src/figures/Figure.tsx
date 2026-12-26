import React, { createContext, isValidElement, useContext, useId, useRef } from 'react';
import { AnimatePresence, LayoutGroup, motion, useInView } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { readingInterval, useSteps, type StepsApi } from './useSteps';
import { useStaticRender } from '../utils/staticRender';

export type FigureKind = 'steps' | 'play' | 'sim' | 'live' | 'compare';

const KIND_LABEL: Record<FigureKind, string> = {
  steps: 'Step through',
  play: 'Playground',
  sim: 'Simulation',
  live: 'Live',
  compare: 'Compare',
};

export interface FigureProps {
  /** Short title shown above the stage. */
  title?: React.ReactNode;
  /** Label chip next to the title. Defaults to "Step through" when steps are given, else "Playground". */
  kind?: FigureKind;
  /** One caption per step. Giving steps turns on the narrated stepper. */
  steps?: React.ReactNode[];
  /** The scene. Use a function to render differently per step. */
  children: React.ReactNode | ((step: number, api: StepsApi) => React.ReactNode);
  /** Controls (sliders, buttons, toggles) rendered under the stage. */
  controls?: React.ReactNode;
  /** Static caption for figures without steps. */
  caption?: React.ReactNode;
  autoplay?: boolean;
  loop?: boolean;
  /** Fixed milliseconds per step. Default: based on caption length. */
  interval?: number;
  variant?: 'default' | 'hero' | 'plain';
  /** Minimum stage height in px. */
  minHeight?: number;
  /** Shows a reset button in the header. */
  onReset?: () => void;
  /** Break out of the text column (default true). */
  wide?: boolean;
  className?: string;
  stageClassName?: string;
}

interface FigureContextValue {
  step: number;
  api: StepsApi | null;
}

const FigureContext = createContext<FigureContextValue>({ step: 0, api: null });

/** Read the current step from anywhere inside a <Figure>. */
export function useFigure() {
  return useContext(FigureContext);
}

function nodeText(n: React.ReactNode): string {
  if (n == null || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(nodeText).join(' ');
  if (isValidElement(n)) return nodeText((n.props as { children?: React.ReactNode }).children);
  return '';
}

export function Figure({
  title,
  kind,
  steps,
  children,
  controls,
  caption,
  autoplay = false,
  loop = false,
  interval,
  variant = 'default',
  minHeight,
  onReset,
  wide = true,
  className = '',
  stageClassName = '',
}: FigureProps) {
  const isStatic = useStaticRender();
  const layoutId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const count = steps?.length ?? 1;
  const hasSteps = !!steps && steps.length > 1;

  const api = useSteps(count, {
    autoplay: autoplay && hasSteps,
    loop,
    inView,
    interval: interval ?? ((i: number) => readingInterval(nodeText(steps?.[i]))),
  });

  const resolvedKind: FigureKind = kind ?? (hasSteps ? 'steps' : 'play');
  const content = typeof children === 'function' ? children(api.step, api) : children;
  const isHero = variant === 'hero';
  const isPlain = variant === 'plain';

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!hasSteps) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      api.next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      api.prev();
    } else if (e.key === ' ' && target === e.currentTarget) {
      e.preventDefault();
      api.toggle();
    }
  };

  const stepInterval =
    interval ?? (hasSteps ? readingInterval(nodeText(steps?.[api.step])) : 3000);

  if (isStatic) {
    return (
      <figure data-figure="">
        {title ? <figcaption>{title}</figcaption> : null}
        {steps && steps.length > 0 ? (
          <ol>
            {steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        ) : (
          <>
            {caption ? <p>{caption}</p> : null}
            <div data-figure-stage="">{content}</div>
          </>
        )}
      </figure>
    );
  }

  return (
    <FigureContext.Provider value={{ step: api.step, api: hasSteps ? api : null }}>
      <figure
        ref={ref}
        tabIndex={hasSteps && !isHero ? 0 : undefined}
        onKeyDown={onKeyDown}
        aria-label={typeof title === 'string' ? title : undefined}
        className={[
          wide ? 'wide' : 'blk',
          'group/figure relative outline-none',
          isHero || isPlain
            ? ''
            : 'overflow-clip rounded-[22px] border border-line bg-surface shadow-md focus-visible:ring-2 focus-visible:ring-accent-line',
          className,
        ].join(' ')}
      >
        {!isHero && !isPlain && (title || onReset) && (
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="eyebrow shrink-0 rounded-full bg-surface-2 px-2 py-[3px] !text-[10px] text-ink-3">
                {KIND_LABEL[resolvedKind]}
              </span>
              {title && (
                <figcaption className="min-w-0 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-balance text-ink">
                  {title}
                </figcaption>
              )}
            </div>
            {onReset && (
              <button
                type="button"
                onClick={() => {
                  onReset();
                  api.go(0);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-ink-3 transition hover:bg-surface-2 hover:text-ink"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </button>
            )}
          </div>
        )}

        <div
          className={[
            'relative',
            isHero
              ? 'overflow-hidden rounded-[28px] border border-line bg-stage shadow-xl'
              : isPlain
                ? ''
                : 'bg-stage',
            stageClassName,
          ].join(' ')}
          style={minHeight ? { minHeight } : undefined}
        >
          <LayoutGroup id={layoutId}>
            <div
              className={
                isPlain ? '' : isHero ? 'px-4 pb-28 pt-8 sm:px-8 sm:pt-10' : 'px-4 py-8 sm:px-8 sm:py-10'
              }
            >
              {content}
            </div>
          </LayoutGroup>

          {isHero && hasSteps && (
            <HeroCaption steps={steps!} api={api} interval={stepInterval} />
          )}
        </div>

        {!isHero && controls && (
          <div className="border-t border-line bg-surface px-4 py-4 sm:px-5">{controls}</div>
        )}

        {!isHero && hasSteps && (
          <Narration steps={steps!} api={api} interval={stepInterval} />
        )}

        {!isHero && !hasSteps && caption && (
          <div className="border-t border-line px-4 py-3.5 text-[14.5px] leading-relaxed text-ink-3 sm:px-5">
            {caption}
          </div>
        )}
      </figure>
    </FigureContext.Provider>
  );
}

function Segments({ api, interval, className = '' }: { api: StepsApi; interval: number; className?: string }) {
  return (
    <div className={`flex gap-1 ${className}`} role="tablist" aria-label="Steps">
      {Array.from({ length: api.count }).map((_, i) => {
        const filled = i < api.step || (i === api.step && !api.playing);
        const current = i === api.step;
        return (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={current}
            aria-label={`Step ${i + 1}`}
            onClick={() => api.go(i)}
            className="group/seg relative h-5 flex-1 cursor-pointer"
          >
            <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-surface-3 transition group-hover/seg:h-[5px]">
              {filled && <span className="absolute inset-0 rounded-full bg-accent" />}
              {current && api.playing && (
                <motion.span
                  key={`${api.step}-${interval}`}
                  className="absolute inset-y-0 left-0 rounded-full bg-accent"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: interval / 1000, ease: 'linear' }}
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function NarrationButtons({ api }: { api: StepsApi }) {
  const neverPlayed = api.step === 0 && !api.playing;
  return (
    <>
      <IconButton label="Previous step" onClick={api.prev} disabled={api.step === 0}>
        <ChevronLeft className="size-4" />
      </IconButton>
      <button
        type="button"
        onClick={api.atEnd && !api.playing ? api.restart : api.toggle}
        aria-label={api.playing ? 'Pause' : api.atEnd ? 'Replay' : 'Play'}
        className="relative grid size-9 place-items-center rounded-full bg-ink text-paper shadow-sm transition hover:scale-[1.04] active:scale-95"
      >
        {neverPlayed && <span className="pulse-ring absolute inset-0 rounded-full text-ink/40" />}
        {api.playing ? (
          <Pause className="size-4" fill="currentColor" />
        ) : api.atEnd ? (
          <RotateCcw className="size-4" />
        ) : (
          <Play className="ml-0.5 size-4" fill="currentColor" />
        )}
      </button>
      <IconButton label="Next step" onClick={api.next} disabled={api.atEnd}>
        <ChevronRight className="size-4" />
      </IconButton>
    </>
  );
}

function Narration({ steps, api, interval }: { steps: React.ReactNode[]; api: StepsApi; interval: number }) {
  return (
    <div className="sticky bottom-0 z-20 border-t border-line bg-surface px-4 pb-4 pt-2 sm:px-5">
      {/* On phones the buttons sit beside the progress bar so the text gets the full width. */}
      <div className="mb-2 flex items-center gap-3 sm:mb-2.5">
        <Segments api={api} interval={interval} className="flex-1" />
        <div className="-mr-1 flex shrink-0 items-center gap-0.5 sm:hidden">
          <NarrationButtons api={api} />
        </div>
      </div>
      <div className="flex items-start gap-3 sm:gap-4">
        <span className="mt-[1px] grid size-7 shrink-0 place-items-center rounded-full bg-accent font-mono text-[12px] font-semibold text-on-accent tabular">
          {api.step + 1}
        </span>
        <div className="min-h-[3.25rem] min-w-0 flex-1" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={api.step}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="rich pretty text-[15px] leading-[1.55] text-ink-2 sm:text-[15.5px] sm:leading-[1.6]"
            >
              {steps[api.step]}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="hidden shrink-0 items-center gap-1 sm:flex">
          <NarrationButtons api={api} />
        </div>
      </div>
    </div>
  );
}

function HeroCaption({ steps, api, interval }: { steps: React.ReactNode[]; api: StepsApi; interval: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-4">
      <div className="pointer-events-auto mx-auto max-w-xl rounded-2xl border border-line bg-surface/90 px-4 py-2.5 shadow-md backdrop-blur-md">
        <Segments api={api} interval={interval} className="-mt-1 mb-0.5" />
        <div className="flex items-center gap-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={api.step}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.2 }}
              className="rich min-h-[2.6em] flex-1 text-[13.5px] leading-snug text-ink-2"
            >
              {steps[api.step]}
            </motion.p>
          </AnimatePresence>
          <button
            type="button"
            onClick={api.toggle}
            aria-label={api.playing ? 'Pause' : 'Play'}
            className="grid size-7 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-surface-2 hover:text-ink"
          >
            {api.playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}
