/** Illustrated tea plantation (stand-in until a real photo is supplied). */
export default function TeaHills({ className }: { className?: string }) {
  const rows = (y: number, n: number, color: string) =>
    Array.from({ length: n }, (_, i) => (
      <path
        key={`${y}-${i}`}
        d={`M-20 ${y + i * 16} Q 200 ${y - 30 + i * 16} 420 ${y + 10 + i * 16} T 860 ${y + i * 16}`}
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
    ));
  return (
    <svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Tea hills">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6EBD2" />
          <stop offset="1" stopColor="#E3E7D2" />
        </linearGradient>
        <radialGradient id="sun" cx="0.72" cy="0.22" r="0.35">
          <stop offset="0" stopColor="#FFF4D6" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFF4D6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="480" fill="url(#sky)" />
      <rect width="800" height="480" fill="url(#sun)" />
      <path d="M0 210 Q 160 140 330 190 T 640 160 T 800 170 V480 H0Z" fill="#B9C6A6" opacity="0.7" />
      <path d="M0 260 Q 220 190 420 250 T 800 220 V480 H0Z" fill="#94AB7B" />
      <g clipPath="inset(0)">{rows(268, 4, '#7A9461')}</g>
      <path d="M0 330 Q 260 270 520 330 T 800 300 V480 H0Z" fill="#6F8D52" />
      {rows(340, 6, '#55733C')}
      <path d="M0 410 Q 300 360 560 410 T 800 400 V480 H0Z" fill="#4E6B37" />
      {rows(418, 4, '#3D5A2B')}
    </svg>
  );
}
