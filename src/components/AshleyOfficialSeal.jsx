import React from 'react';

/**
 * Official ASHLEY DK97 Sulaimaniyah Heritage Seal & Holiday Signature Stamp.
 * Reused across the Storefront Footer, A4 Print Cover & Pages, Slideshow Album, and Wishlist Drawer.
 */
export default function AshleyOfficialSeal({
  variant = 'velvet',
  size = 'md',
  className = '',
  showLabel = true,
}) {
  const dims =
    size === 'xs'
      ? 30
      : size === 'sm'
        ? 40
        : size === 'lg'
          ? 88
          : 54;

  const palette =
    variant === 'print'
      ? {
          outerStroke: '#7a0e19',
          innerStroke: '#b45309',
          coreFill: '#7a0e19',
          monogram: '#fef08a',
          ringText: '#7a0e19',
          leaf: '#15803d',
          berry: '#dc2626',
          labelColor: 'text-[#7a0e19]',
          subColor: 'text-amber-700',
        }
      : variant === 'frost'
        ? {
            outerStroke: '#0284c7',
            innerStroke: '#dc2626',
            coreFill: '#0c4a6e',
            monogram: '#fde047',
            ringText: '#0369a1',
            leaf: '#059669',
            berry: '#e11d48',
            labelColor: 'text-sky-900',
            subColor: 'text-rose-600',
          }
        : variant === 'classic'
          ? {
              outerStroke: '#1e293b',
              innerStroke: '#2563eb',
              coreFill: '#0f172a',
              monogram: '#ffffff',
              ringText: '#334155',
              leaf: '#059669',
              berry: '#dc2626',
              labelColor: 'text-slate-800',
              subColor: 'text-blue-600',
            }
          : {
              outerStroke: '#fbbf24',
              innerStroke: '#fde68a',
              coreFill: '#660914',
              monogram: '#fef08a',
              ringText: '#fde68a',
              leaf: '#22c55e',
              berry: '#ef4444',
              labelColor: 'text-amber-200',
              subColor: 'text-amber-400',
            };

  const uid = React.useId().replace(/:/g, '');

  return (
    <div className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <svg
        width={dims}
        height={dims}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="ASHLEY DK97 Official Seal"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <path id={`seal-top-${uid}`} d="M 16,50 A 34,34 0 1,1 84,50" />
          <path id={`seal-bot-${uid}`} d="M 85,52 A 35,35 0 1,1 15,52" />
        </defs>

        {/* Outer Scalloped Gold/Crimson Ring */}
        <circle
          cx="50"
          cy="50"
          r="46"
          stroke={palette.outerStroke}
          strokeWidth="2.4"
          strokeDasharray="3.5 2.5"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke={palette.innerStroke}
          strokeWidth="1.4"
        />

        {/* Curved Heritage Seal Text */}
        <text
          fill={palette.ringText}
          fontSize="8.3"
          fontWeight="900"
          letterSpacing="1.8"
          fontFamily="sans-serif"
        >
          <textPath href={`#seal-top-${uid}`} startOffset="50%" textAnchor="middle">
            ASHLEY • DK97
          </textPath>
        </text>

        <text
          fill={palette.ringText}
          fontSize="7.4"
          fontWeight="800"
          letterSpacing="1.3"
          fontFamily="sans-serif"
        >
          <textPath href={`#seal-bot-${uid}`} startOffset="50%" textAnchor="middle">
            SULAIMANIYAH • 1945
          </textPath>
        </text>

        {/* Central Wax / Metallic Core */}
        <circle
          cx="50"
          cy="50"
          r="25"
          fill={palette.coreFill}
          stroke={palette.outerStroke}
          strokeWidth="2"
        />
        <circle
          cx="50"
          cy="50"
          r="21"
          stroke={palette.innerStroke}
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />

        {/* Monogram A + Crown Star */}
        <path
          d="M50 31 L51.4 34.4 L55 34.8 L52.2 37.1 L53 40.5 L50 38.7 L47 40.5 L47.8 37.1 L45 34.8 L48.6 34.4 Z"
          fill={palette.monogram}
          opacity="0.95"
        />
        <text
          x="50"
          y="58"
          textAnchor="middle"
          fill={palette.monogram}
          fontSize="16"
          fontWeight="900"
          letterSpacing="0.8"
          fontFamily="serif"
        >
          DK97
        </text>

        {/* Holly & Pine Corner Signature */}
        <path
          d="M22 49 C17 44 13 48 16 53 C19 52 21 51 22 49 Z"
          fill={palette.leaf}
        />
        <path
          d="M78 49 C83 44 87 48 84 53 C81 52 79 51 78 49 Z"
          fill={palette.leaf}
        />
        <circle cx="15.5" cy="50" r="2.2" fill={palette.berry} />
        <circle cx="84.5" cy="50" r="2.2" fill={palette.berry} />
      </svg>

      {showLabel && (
        <div className="leading-tight text-start">
          <div className={`text-[11px] font-black tracking-wider uppercase ${palette.labelColor}`}>
            ASHLEY DK97
          </div>
          <div className={`text-[9.5px] font-bold ${palette.subColor}`}>
            مۆری فەرمی ئەلبووم • SULAIMANIYAH
          </div>
        </div>
      )}
    </div>
  );
}
