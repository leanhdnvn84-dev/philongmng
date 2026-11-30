import type { CupLook } from '@/data/menu';

type Props = {
  look: CupLook;
  /** 0–100, controls how much syrup streaks down the wall */
  sugar?: number;
  /** 0–100, number of ice cubes shown */
  ice?: number;
  /** unique id for SVG defs */
  uid: string;
  className?: string;
  title?: string;
};

const STREAKS = [
  'M52 78 C66 120 44 165 60 252',
  'M78 74 C70 130 92 170 76 254',
  'M104 74 C116 118 94 178 108 256',
  'M130 74 C120 128 142 168 126 254',
  'M152 78 C140 118 160 170 144 250',
  'M66 90 C84 140 58 190 88 252',
];

const PEARLS: [number, number][] = [
  [62, 246], [78, 250], [94, 247], [110, 251], [126, 247], [140, 244],
  [70, 234], [88, 236], [104, 235], [120, 237], [136, 232], [96, 224], [116, 225],
];

const ICE: [number, number, number][] = [
  [58, 108, -12], [112, 120, 10], [82, 150, 6], [130, 160, -8], [64, 176, 14],
];

/**
 * Illustrated cup used everywhere instead of stock photos. Shape is
 * deliberately simple so a real product photo can replace it later.
 */
export default function Cup({ look, sugar = 50, ice = 50, uid, className, title }: Props) {
  const clip = `cup-clip-${uid}`;
  const shade = `cup-shade-${uid}`;
  const streakCount = Math.round((sugar / 100) * STREAKS.length);
  const iceCount = Math.round((ice / 100) * ICE.length);
  const liquidTop = look.top ? 92 : 70;

  return (
    <svg viewBox="0 0 200 280" className={className} role="img" aria-label={title}>
      {title ? <title>{title}</title> : null}
      <defs>
        <clipPath id={clip}>
          <path d="M32 60 L168 60 L152 262 Q150 270 142 270 L58 270 Q50 270 48 262 Z" />
        </clipPath>
        <linearGradient id={shade} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.18" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
        <filter id={`soft-${uid}`} x="-20%" y="-5%" width="140%" height="110%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      <g clipPath={`url(#${clip})`}>
        <rect x="0" y="60" width="200" height="220" fill="#FFFDF8" />
        <rect x="0" y={liquidTop} width="200" height={280 - liquidTop} fill={look.liquid} />
        {look.top ? (
          <path
            d="M0 64 L200 64 L200 96 Q170 104 140 96 Q110 88 80 98 Q50 106 0 96 Z"
            fill={look.top}
          />
        ) : null}

        {look.streak ? (
          <g filter={`url(#soft-${uid})`}>
          {STREAKS.map((d, i) => (
              <path
                key={d}
                d={d}
                fill="none"
                stroke={look.streak}
                strokeWidth={i % 2 ? 6 : 10}
                strokeLinecap="round"
                opacity={i < streakCount ? 0.7 : 0}
                style={{ transition: 'opacity 420ms ease' }}
              />
            ))}
          </g>
        ) : null}

        {look.streak ? (
          <rect
            x="0"
            width="200"
            fill={look.streak}
            opacity="0.9"
            y={270 - (sugar / 100) * 34}
            height={(sugar / 100) * 34 + 2}
            style={{ transition: 'all 420ms ease' }}
          />
        ) : null}

        {ICE.map(([x, y, r], i) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="26"
            height="26"
            rx="5"
            transform={`rotate(${r} ${x + 13} ${y + 13})`}
            fill="#fff"
            stroke="#fff"
            strokeOpacity="0.9"
            fillOpacity="0.35"
            opacity={i < iceCount ? 1 : 0}
            style={{ transition: 'opacity 300ms ease' }}
          />
        ))}

        {look.cubes
          ? [
              [52, 70, 8], [86, 64, -10], [122, 70, 14], [146, 66, -4],
            ].map(([x, y, r]) => (
              <rect
                key={`c${x}`}
                x={x}
                y={y}
                width="22"
                height="22"
                rx="4"
                fill={look.cubes}
                transform={`rotate(${r} ${x + 11} ${y + 11})`}
              />
            ))
          : null}

        {look.pearls
          ? PEARLS.map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="8.5" fill="#2A1A10" />
            ))
          : null}

        <rect x="0" y="60" width="200" height="220" fill={`url(#${shade})`} />
      </g>

      {/* rim + outline */}
      <path
        d="M32 60 L168 60 L152 262 Q150 270 142 270 L58 270 Q50 270 48 262 Z"
        fill="none"
        stroke="#35271F"
        strokeOpacity="0.18"
        strokeWidth="2"
      />
      <rect x="26" y="52" width="148" height="10" rx="5" fill="#F4EEDF" stroke="#35271F" strokeOpacity="0.15" />
    </svg>
  );
}
