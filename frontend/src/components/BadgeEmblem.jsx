const PALETTES = {
  emerald: { start: '#10b981', end: '#047857', stroke: '#a7f3d0', glow: 'rgba(16, 185, 129, 0.35)' },
  royal: { start: '#2563eb', end: '#1e3a8a', stroke: '#fbbf24', glow: 'rgba(37, 99, 235, 0.35)' },
  purple: { start: '#9333ea', end: '#581c87', stroke: '#fbbf24', glow: 'rgba(147, 51, 234, 0.35)' },
  teal: { start: '#0d9488', end: '#115e59', stroke: '#fbbf24', glow: 'rgba(13, 148, 136, 0.35)' },
  orange: { start: '#f97316', end: '#b45309', stroke: '#fde047', glow: 'rgba(249, 115, 22, 0.35)' },
};

export default function BadgeEmblem({ badge, locked = false, size = 'lg' }) {
  const palette = PALETTES[badge.palette] || PALETTES.emerald;
  const px = size === 'sm' ? 28 : 88;
  const gradId = `grad-${badge.id}-${size}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 100 100"
      className={`emblem-svg ${locked ? 'emblem-locked' : ''}`}
      style={!locked ? { filter: `drop-shadow(0 6px 12px ${palette.glow})` } : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={locked ? '#cbd5e1' : palette.start} />
          <stop offset="100%" stopColor={locked ? '#94a3b8' : palette.end} />
        </linearGradient>
      </defs>

      {badge.shape === 'hexagon' ? (
        <polygon
          points="50,6 90,28 90,72 50,94 10,72 10,28"
          fill={`url(#${gradId})`}
          stroke={locked ? '#e2e8f0' : palette.stroke}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M50 6 L88 20 V50 C88 74 50 93 50 93 C50 93 12 74 12 50 V20 Z"
          fill={`url(#${gradId})`}
          stroke={locked ? '#e2e8f0' : palette.stroke}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      )}

      {/* Inner subtle ring */}
      <circle
        cx="50"
        cy="49"
        r="24"
        fill="rgba(255,255,255,0.14)"
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="1.5"
      />

      {/* Center crisp icon */}
      {badge.icon === 'leaf' && (
        <path
          d="M37 60 C37 44 50 34 64 34 C64 49 54 62 37 60 Z M37 60 L53 45"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {badge.icon === 'shield' && (
        <path
          d="M38 50 L46 58 L63 41"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {badge.icon === 'heart' && (
        <path
          d="M50 62 C50 62 34 52 34 42 C34 37 38 34 42 34 C46 34 49 37 50 39 C51 37 54 34 58 34 C62 34 66 37 66 42 C66 52 50 62 50 62 Z"
          fill="#ffffff"
        />
      )}
      {badge.icon === 'crown' && (
        <path
          d="M33 59 L36 41 L45 50 L50 37 L55 50 L64 41 L67 59 Z"
          fill="#fde047"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {badge.icon === 'trophy' && (
        <path
          d="M40 36 H60 V47 C60 53 55.5 57 50 57 C44.5 57 40 53 40 47 Z M40 40 H34 C34 46 37 48 40 48 M60 40 H66 C66 46 63 48 60 48 M50 57 V64 M43 64 H57"
          fill="none"
          stroke="#fde047"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
