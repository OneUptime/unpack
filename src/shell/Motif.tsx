import React from 'react';
import type { SiteSlug } from '../data/sites';

// Generative cover art: one small, abstract drawing per topic, in the topic's accent.
// Drawn on a 320 × 200 canvas. Parts with class "m-move" drift on hover.

const L = { stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const S = { ...L, fill: 'none' } as const;

function Linux() {
  return (
    <g>
      <circle cx="160" cy="100" r="78" {...S} strokeDasharray="3 7" opacity="0.5" />
      <circle cx="160" cy="100" r="50" {...S} opacity="0.75" />
      <circle cx="160" cy="100" r="22" fill="currentColor" opacity="0.9" />
      {[0, 50, 110, 165, 215, 280, 325].map((a, i) => {
        const r = (a * Math.PI) / 180;
        const x = 160 + Math.cos(r) * 78;
        const y = 100 + Math.sin(r) * 78;
        return (
          <g key={i} className="m-move" style={{ transitionDelay: `${i * 30}ms` }}>
            <line x1={x} y1={y} x2={160 + Math.cos(r) * 52} y2={100 + Math.sin(r) * 52} {...S} opacity="0.45" />
            <rect x={x - 6} y={y - 6} width="12" height="12" rx="3" fill="var(--surface)" {...L} />
          </g>
        );
      })}
    </g>
  );
}

function Networking() {
  const pts: [number, number][] = [
    [50, 60], [110, 40], [170, 80], [240, 45], [280, 110], [210, 150], [130, 140], [70, 130],
  ];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [1, 6], [2, 5], [2, 6], [3, 5]];
  return (
    <g>
      {edges.map(([a, b], i) => (
        <line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} {...S} opacity="0.4" />
      ))}
      <path d="M50 60 L110 40 L170 80 L210 150 L280 110" {...S} strokeWidth={3} className="dash-flow" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 || i === 4 ? 9 : 6} fill={i === 0 || i === 4 ? 'currentColor' : 'var(--surface)'} {...L} />
      ))}
    </g>
  );
}

function Docker() {
  const rows = [
    [0, 1, 2, 3],
    [0, 1, 2],
    [1, 2],
  ];
  return (
    <g>
      <path d="M40 168 H280" {...S} opacity="0.5" />
      {rows.map((row, r) =>
        row.map((c) => {
          const x = 62 + c * 50 + r * 0;
          const y = 128 - r * 38;
          const hot = r === 2 && c === 2;
          return (
            <g key={`${r}-${c}`} className={hot ? 'm-move' : ''}>
              <rect x={x} y={y} width="44" height="32" rx="5" fill={hot ? 'currentColor' : 'var(--surface)'} {...L} />
              {!hot && [10, 20, 30].map((dx) => <line key={dx} x1={x + dx + 2} y1={y + 8} x2={x + dx + 2} y2={y + 24} {...S} strokeWidth={1.4} opacity="0.4" />)}
            </g>
          );
        }),
      )}
    </g>
  );
}

function Kubernetes() {
  const spokes = Array.from({ length: 7 }, (_, i) => (i / 7) * Math.PI * 2 - Math.PI / 2);
  return (
    <g>
      <circle cx="160" cy="100" r="62" {...S} opacity="0.35" />
      <circle cx="160" cy="100" r="18" fill="currentColor" />
      {spokes.map((a, i) => {
        const x = 160 + Math.cos(a) * 62;
        const y = 100 + Math.sin(a) * 62;
        return (
          <g key={i} className="m-move" style={{ transitionDelay: `${i * 25}ms` }}>
            <line x1={160 + Math.cos(a) * 20} y1={100 + Math.sin(a) * 20} x2={x} y2={y} {...S} opacity="0.6" />
            <rect x={x - 9} y={y - 9} width="18" height="18" rx="4" fill="var(--surface)" {...L} />
          </g>
        );
      })}
    </g>
  );
}

function Terraform() {
  const nodes: [number, number][] = [
    [60, 100], [140, 55], [140, 145], [220, 40], [220, 100], [220, 160], [290, 100],
  ];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [5, 6]];
  return (
    <g>
      {edges.map(([a, b], i) => (
        <path
          key={i}
          d={`M${nodes[a][0]} ${nodes[a][1]} C ${(nodes[a][0] + nodes[b][0]) / 2} ${nodes[a][1]}, ${(nodes[a][0] + nodes[b][0]) / 2} ${nodes[b][1]}, ${nodes[b][0]} ${nodes[b][1]}`}
          {...S}
          opacity="0.45"
        />
      ))}
      {nodes.map(([x, y], i) => (
        <rect key={i} x={x - 14} y={y - 10} width="28" height="20" rx="5" fill={i === 0 ? 'currentColor' : 'var(--surface)'} {...L} className={i === 6 ? 'm-move' : ''} />
      ))}
    </g>
  );
}

function Postgres() {
  return (
    <g>
      <rect x="130" y="22" width="60" height="24" rx="6" fill="currentColor" />
      {[70, 160, 250].map((x, i) => (
        <g key={i}>
          <path d={`M160 46 L${x} 84`} {...S} opacity="0.5" />
          <rect x={x - 30} y="84" width="60" height="22" rx="6" fill="var(--surface)" {...L} />
          {[-22, 0, 22].map((dx, j) => (
            <g key={j} className={i === 1 && j === 1 ? 'm-move' : ''}>
              <path d={`M${x} 106 L${x + dx} 140`} {...S} opacity="0.35" />
              <rect x={x + dx - 9} y="140" width="18" height="30" rx="4" fill={i === 1 && j === 1 ? 'currentColor' : 'var(--surface)'} {...L} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function OpenTelemetry() {
  const spans = [
    [40, 260, 0],
    [60, 140, 1],
    [80, 60, 2],
    [150, 90, 2],
    [210, 80, 1],
    [225, 50, 2],
  ];
  return (
    <g>
      {spans.map(([x, w, d], i) => (
        <g key={i} className={i === 3 ? 'm-move' : ''}>
          <rect x={x} y={34 + i * 24} width={w} height="14" rx="4" fill={i === 3 ? 'currentColor' : 'var(--surface)'} {...L} />
          {i > 0 && <path d={`M${x} ${34 + i * 24 + 7} H${x - 8} V${34 + (i - 1) * 24 + 14}`} {...S} opacity="0.35" />}
          <circle cx={x} cy={34 + i * 24 + 7} r="2.5" fill="currentColor" opacity={d === 0 ? 1 : 0.6} />
        </g>
      ))}
    </g>
  );
}

function Prometheus() {
  const pts = [140, 128, 132, 110, 118, 96, 102, 70, 84, 60, 74, 48];
  const d = pts.map((y, i) => `${i === 0 ? 'M' : 'L'}${40 + i * 22} ${y}`).join(' ');
  return (
    <g>
      {[60, 100, 140].map((y) => (
        <line key={y} x1="36" y1={y} x2="284" y2={y} {...S} strokeWidth={1} opacity="0.2" />
      ))}
      <path d={`${d} L282 170 L40 170 Z`} fill="currentColor" opacity="0.1" />
      <path d={d} {...S} strokeWidth={2.5} />
      {pts.map((y, i) => (
        <circle key={i} cx={40 + i * 22} cy={y} r="3.5" fill="var(--surface)" {...L} className={i === pts.length - 1 ? 'm-move' : ''} />
      ))}
    </g>
  );
}

function Observability() {
  const dots: [number, number][] = [
    [80, 60], [96, 90], [120, 70], [210, 60], [230, 120], [100, 140], [250, 80], [190, 150], [70, 110], [260, 140], [140, 40], [175, 45],
  ];
  return (
    <g>
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4" fill="currentColor" opacity="0.35" />
      ))}
      <g className="m-move">
        <circle cx="170" cy="100" r="44" fill="var(--surface)" {...L} strokeWidth={2.5} />
        <circle cx="170" cy="100" r="44" fill="currentColor" opacity="0.08" />
        <line x1="201" y1="131" x2="230" y2="160" {...S} strokeWidth={5} />
        <circle cx="160" cy="92" r="6" fill="currentColor" />
        <circle cx="182" cy="108" r="4" fill="currentColor" opacity="0.6" />
      </g>
    </g>
  );
}

function Sre() {
  return (
    <g>
      <path d="M70 150 A90 90 0 0 1 250 150" {...S} strokeWidth={14} opacity="0.15" />
      <path d="M70 150 A90 90 0 0 1 210 77" {...S} strokeWidth={14} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = Math.PI + (i / 4) * Math.PI;
        return (
          <line key={i} x1={160 + Math.cos(a) * 70} y1={150 + Math.sin(a) * 70} x2={160 + Math.cos(a) * 62} y2={150 + Math.sin(a) * 62} {...S} opacity="0.5" />
        );
      })}
      <g className="m-rot">
        <line x1="160" y1="150" x2="200" y2="96" {...S} strokeWidth={3} />
      </g>
      <circle cx="160" cy="150" r="8" fill="currentColor" />
    </g>
  );
}

function Mcp() {
  const left = [50, 100, 150];
  const right = [40, 80, 120, 160];
  return (
    <g>
      {left.map((y, i) => (
        <g key={`l${i}`}>
          <path d={`M78 ${y} C 120 ${y}, 120 100, 140 100`} {...S} opacity="0.45" />
          <rect x="40" y={y - 12} width="38" height="24" rx="7" fill="var(--surface)" {...L} />
        </g>
      ))}
      {right.map((y, i) => (
        <g key={`r${i}`} className={i === 1 ? 'm-move' : ''}>
          <path d={`M180 100 C 200 100, 200 ${y}, 242 ${y}`} {...S} opacity="0.45" />
          <circle cx="254" cy={y} r="12" fill={i === 1 ? 'currentColor' : 'var(--surface)'} {...L} />
        </g>
      ))}
      <rect x="138" y="78" width="44" height="44" rx="12" fill="currentColor" />
      <path d="M152 92 V100 M168 92 V100 M148 100 H172 V106 A12 12 0 0 1 148 106 Z" stroke="var(--surface)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Hub() {
  return (
    <g>
      <rect x="110" y="70" width="40" height="40" rx="9" fill="currentColor" />
      <rect x="110" y="118" width="40" height="40" rx="9" fill="currentColor" opacity="0.5" />
      <rect x="158" y="118" width="40" height="40" rx="9" fill="currentColor" />
      <rect x="172" y="40" width="46" height="46" rx="10" fill="currentColor" className="m-move" transform="rotate(14 195 63)" />
    </g>
  );
}

const MOTIFS: Record<SiteSlug, () => React.JSX.Element> = {
  hub: Hub,
  linux: Linux,
  networking: Networking,
  docker: Docker,
  kubernetes: Kubernetes,
  terraform: Terraform,
  postgres: Postgres,
  opentelemetry: OpenTelemetry,
  prometheus: Prometheus,
  observability: Observability,
  sre: Sre,
  mcp: Mcp,
};

export function Motif({ slug, className = '' }: { slug: SiteSlug; className?: string }) {
  const Draw = MOTIFS[slug];
  return (
    <svg viewBox="0 0 320 200" className={`motif text-accent ${className}`} aria-hidden="true">
      <Draw />
    </svg>
  );
}
