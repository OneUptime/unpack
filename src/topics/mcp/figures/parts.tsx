import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Arrow, Node } from '../../../learn';

/** One server connected to the host: the connection, then the server. */
export interface Lane {
  key: string;
  icon: LucideIcon;
  label: string;
  /** Shown under the label from `sm` up (phones have no room for it). */
  sub?: React.ReactNode;
  active?: boolean;
  dim?: boolean;
  /** Light up the wire without highlighting the server. */
  lit?: boolean;
  /** A message on the wire: 'out' = host → server, 'back' = server → host. */
  traffic?: 'out' | 'back';
  /** Label on the connection from `sm` up. A Token works here. */
  wire?: React.ReactNode;
  /** Short text label on the vertical connection on phones. */
  wireMobile?: React.ReactNode;
  /** Token floating above the server on phones, where the wire has no room. */
  token?: React.ReactNode;
}

/**
 * Connections from a host card (drawn by the caller, right before this) to its servers.
 * From `sm` up the lanes stack to the right of the host with horizontal wires;
 * on phones they sit side by side under it with vertical wires.
 * `plug` puts a small chip on the host's edge at the start of every wire (the MCP client).
 */
export function ServerLanes({
  lanes,
  plug,
  wireWidth = 92,
  className = '',
}: {
  lanes: Lane[];
  plug?: (lane: Lane) => React.ReactNode;
  wireWidth?: number;
  className?: string;
}) {
  return (
    <div
      className={`relative z-10 grid gap-2 sm:flex sm:flex-col sm:justify-around sm:gap-3 ${className}`}
      style={{ gridTemplateColumns: `repeat(${lanes.length}, minmax(0, 1fr))` }}
    >
      {lanes.map((lane) => {
        const moving = !!lane.traffic;
        const lit = moving || !!lane.active || !!lane.lit;
        return (
          <div key={lane.key} className="flex min-w-0 flex-col items-center sm:flex-row sm:items-center">
            {plug && <div className="-mt-[11px] shrink-0 sm:-ml-[26px] sm:mt-0">{plug(lane)}</div>}
            <div className="sm:hidden">
              <Arrow
                dir={lane.traffic === 'back' ? 'up' : 'down'}
                both={!moving}
                flow={moving}
                active={lit}
                length={plug ? 24 : 30}
                label={lane.wireMobile}
              />
            </div>
            <div className="hidden shrink-0 self-stretch sm:flex" style={{ width: plug ? wireWidth - 26 : wireWidth }}>
              <Arrow
                dir={lane.traffic === 'back' ? 'left' : 'right'}
                both={!moving}
                flow={moving}
                active={lit}
                label={lane.wire}
              />
            </div>
            <div className="w-full sm:hidden">
              <Node
                icon={lane.icon}
                label={lane.label}
                size="sm"
                stacked
                active={lane.active}
                dim={lane.dim}
                slot={lane.token}
                className="w-full"
              />
            </div>
            <div className="hidden min-w-0 flex-1 sm:block">
              <Node
                icon={lane.icon}
                label={lane.label}
                sub={lane.sub}
                size="sm"
                active={lane.active}
                dim={lane.dim}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The small "client" chip that sits on the host's edge, one per server. */
export function ClientPlug({ lit = false, label = 'client' }: { lit?: boolean; label?: string }) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full border bg-surface px-2 py-[3px] font-mono text-[10.5px] font-medium leading-none shadow-xs transition-colors duration-300',
        lit ? 'border-accent-line text-accent-ink shadow-[0_0_0_3px_var(--accent-soft)]' : 'border-line-2 text-ink-3',
      ].join(' ')}
    >
      {label}
    </span>
  );
}
