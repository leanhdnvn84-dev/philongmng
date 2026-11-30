/** Decorative tea leaves for banner corners (purely visual). */
const LEAF = 'M0 0 C18 -26 62 -30 96 0 C62 30 18 26 0 0 Z';

type L = { x: number; y: number; r: number; s: number; c: string };

export default function Leaves({ items, className }: { items: L[]; className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 300 300" fill="none">
      {items.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s})`}>
          <path d={LEAF} fill={l.c} />
          <path d="M4 0 C34 -2 64 -1 92 0" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.6" />
        </g>
      ))}
    </svg>
  );
}

export const leftCluster: L[] = [
  { x: -20, y: 60, r: -25, s: 1.6, c: '#7E9B5A' },
  { x: 10, y: 150, r: 15, s: 1.3, c: '#9DB27A' },
  { x: -30, y: 230, r: -5, s: 1.5, c: '#6C8A4A' },
  { x: 60, y: 30, r: 40, s: 0.9, c: '#B5C597' },
];
export const rightCluster: L[] = [
  { x: 300, y: 40, r: 200, s: 1.5, c: '#7E9B5A' },
  { x: 310, y: 140, r: 165, s: 1.2, c: '#9DB27A' },
  { x: 300, y: 250, r: 190, s: 1.4, c: '#6C8A4A' },
];
