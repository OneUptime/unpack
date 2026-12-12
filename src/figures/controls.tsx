import React, { useId } from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

/** A row of controls under a figure stage. */
export function Controls({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-end gap-x-6 gap-y-4 ${className}`}>{children}</div>;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  className = '',
  hint,
}: {
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => React.ReactNode;
  className?: string;
  hint?: React.ReactNode;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <label className={`flex min-w-[200px] flex-1 flex-col gap-1.5 ${className}`}>
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-medium text-ink-2">{label}</span>
        <span className="tabular font-mono text-[13px] font-semibold text-ink">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--fill' as string]: `${fill}%` }}
      />
      {hint && <span className="text-[12px] text-ink-3">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className = '',
  size = 'md',
}: {
  label?: React.ReactNode;
  options: { value: T; label: React.ReactNode; icon?: LucideIcon }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const pillId = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <span className="text-[13px] font-medium text-ink-2">{label}</span>}
      <div className="relative inline-flex w-fit flex-wrap gap-0.5 rounded-full border border-line bg-surface-2 p-[3px]">
        {options.map((o) => {
          const active = o.value === value;
          const Icon = o.icon;
          return (
            <button
              key={String(o.value)}
              type="button"
              onClick={() => onChange(o.value)}
              aria-pressed={active}
              className={[
                'relative inline-flex items-center gap-1.5 rounded-full font-medium transition-colors',
                size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]',
                active ? 'text-ink' : 'text-ink-3 hover:text-ink-2',
              ].join(' ')}
            >
              {active && (
                <motion.span
                  layoutId={`seg-${pillId}`}
                  className="absolute inset-0 rounded-full border border-line bg-surface shadow-sm"
                  transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
              )}
              <span className="relative inline-flex items-center gap-1.5">
                {Icon && <Icon className="size-3.5" />}
                {o.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  className = '',
}: {
  label: React.ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2.5 text-[13px] font-medium text-ink-2 ${className}`}
    >
      <span
        className={`relative h-[22px] w-[38px] rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-surface-3'}`}
      >
        <motion.span
          className="absolute top-[3px] size-4 rounded-full bg-white shadow-sm"
          animate={{ left: checked ? 19 : 3 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      </span>
      {label}
    </button>
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  icon: Icon,
  disabled,
  className = '',
  size = 'md',
  type = 'button',
}: {
  children?: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';
  icon?: LucideIcon;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  type?: 'button' | 'submit';
}) {
  const styles = {
    primary: 'bg-ink text-paper hover:opacity-90 shadow-sm',
    accent: 'bg-accent text-on-accent hover:brightness-110 shadow-sm',
    secondary: 'border border-line-2 bg-surface text-ink hover:border-line-3 hover:bg-surface-2 shadow-xs',
    ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
    danger: 'border border-bad-line bg-bad-soft text-bad hover:bg-bad hover:text-white',
  }[variant];
  const sizes = size === 'sm' ? 'h-8 px-3 text-[12.5px] gap-1.5' : 'h-9 px-4 text-[13.5px] gap-2';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${sizes} ${styles} ${className}`}
    >
      {Icon && <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} />}
      {children}
    </button>
  );
}
