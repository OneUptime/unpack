import React from 'react';

/**
 * Small pieces shared by the Terraform figures.
 */

/** The last line of every `terraform plan`, with the counts coloured the way Terraform colours them. */
export function PlanSummary({
  add,
  change,
  destroy,
  showZero = false,
  className = '',
}: {
  add: number;
  change: number;
  destroy: number;
  /** Print “Plan: 0 to add…” instead of “No changes.” (a plan that only moves things). */
  showZero?: boolean;
  className?: string;
}) {
  if (add + change + destroy === 0 && !showZero) {
    return (
      <div className={`font-mono text-[12px] leading-relaxed text-ink-2 ${className}`}>
        <span className="font-semibold text-ok">No changes.</span> Your infrastructure matches the configuration.
      </div>
    );
  }
  const part = (n: number, label: string, tone: string) => (
    <span className={n > 0 ? `font-semibold ${tone}` : 'text-ink-3'}>
      {n} {label}
    </span>
  );
  return (
    <div className={`font-mono text-[12px] leading-relaxed text-ink-2 ${className}`}>
      <span className="font-semibold text-ink">Plan:</span> {part(add, 'to add', 'text-ok')},{' '}
      {part(change, 'to change', 'text-warn')}, {part(destroy, 'to destroy', 'text-bad')}.
    </div>
  );
}

/** A one-command terminal strip: the command on top, its last line of output below. */
export function CommandStrip({
  cmd,
  children,
  className = '',
}: {
  /** Leave empty to show a blinking cursor. */
  cmd?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-line-2 bg-surface px-3.5 py-2.5 font-mono text-[11.5px] leading-[1.65] shadow-xs ${className}`}
    >
      <div className="text-ink-2">
        <span className="select-none text-accent">$ </span>
        {cmd ?? <span className="caret inline-block h-[1.1em] w-[0.55em] translate-y-[2px] bg-ink-3" />}
      </div>
      <div className="min-h-[1.65em]">{children}</div>
    </div>
  );
}

/** “Apply complete! Resources: …” */
export function ApplyComplete({ added, changed, destroyed }: { added: number; changed: number; destroyed: number }) {
  return (
    <span className="text-ink-2">
      <span className="font-semibold text-ok">Apply complete!</span> Resources: {added} added, {changed} changed,{' '}
      {destroyed} destroyed.
    </span>
  );
}
