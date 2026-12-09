import { useId } from 'react';
import { getInitials } from '../../utils/formatters';

export function RawIsWarLogo({ className = 'h-10 w-auto' }) {
  const uid = useId().replace(/:/g, '');
  const goldId = `riw-gold-${uid}`;
  const steelId = `riw-steel-${uid}`;
  const redId = `riw-red-${uid}`;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <img
        src="/favicon.svg"
        alt="RAW IS WAR Championship Crest"
        className="h-full w-auto shrink-0 drop-shadow-[0_4px_12px_rgba(220,38,38,0.38)]"
      />
      <svg
        viewBox="0 0 218 48"
        className="h-[88%] w-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="RAW IS WAR Wordmark"
      >
        <defs>
          <linearGradient id={steelId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#E4E4E7" />
            <stop offset="68%" stopColor="#A1A1AA" />
            <stop offset="100%" stopColor="#F4F4F5" />
          </linearGradient>
          <linearGradient id={goldId} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="30%" stopColor="#FDE68A" />
            <stop offset="60%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id={redId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="50%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
        </defs>

        {/* Metallic Brushed Steel + Cast Gold Broadcast Lockup */}
        <text
          x="1"
          y="29"
          fill={`url(#${steelId})`}
          stroke="#09090D"
          strokeWidth="0.9"
          fontFamily="'Bebas Neue', Impact, sans-serif"
          fontSize="31"
          letterSpacing="2.8"
          fontWeight="800"
        >
          RAW{' '}
          <tspan fill={`url(#${redId})`}>IS</tspan>{' '}
          <tspan fill={`url(#${goldId})`}>WAR</tspan>
        </text>

        {/* Precision Metallic Underline Rule */}
        <line x1="1" y1="34.5" x2="210" y2="34.5" stroke={`url(#${goldId})`} strokeWidth="1.2" opacity="0.85" />

        <text
          x="2"
          y="44.5"
          fill="#D4D4D8"
          fontFamily="'Inter', sans-serif"
          fontSize="8.2"
          letterSpacing="3.2"
          fontWeight="700"
        >
          WRESTLING HISTORY ARCHIVE
        </text>
      </svg>
    </div>
  );
}

export function ArenaLightsGraphic({ className = 'w-full h-44' }) {
  return (
    <svg viewBox="0 0 800 220" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="beam-red-1" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="beam-gold-1" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Overhead Steel Truss */}
      <rect x="40" y="14" width="720" height="14" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
      <path d="M55 14 L75 28 L95 14 L115 28 L135 14 L155 28 L175 14 L195 28 L215 14 L235 28 L255 14 L275 28 L295 14 L315 28 L335 14 L355 28 L375 14 L395 28 L415 14 L435 28 L455 14 L475 28 L495 14 L515 28 L535 14 L555 28 L575 14 L595 28 L615 14 L635 28 L655 14 L675 28 L695 14 L715 28 L735 14" stroke="#52525B" strokeWidth="1.2" />
      {/* Volumetric Beams */}
      <polygon points="150,34 40,220 280,220" fill="url(#beam-red-1)" />
      <polygon points="290,34 190,220 430,220" fill="url(#beam-gold-1)" />
      <polygon points="510,34 370,220 610,220" fill="url(#beam-gold-1)" />
      <polygon points="650,34 520,220 760,220" fill="url(#beam-red-1)" />
      {/* Spotlight Fixtures */}
      {[150, 290, 400, 510, 650].map((x, idx) => (
        <g key={x}>
          <rect x={x - 12} y="26" width="24" height="12" rx="3" fill="#27272A" stroke="#71717A" />
          <circle cx={x} cy="38" r="5" fill={idx % 2 === 0 ? '#EF4444' : '#FDE68A'} />
        </g>
      ))}
    </svg>
  );
}

export function EntranceStageGraphic({ className = 'w-full h-56' }) {
  return (
    <svg viewBox="0 0 640 280" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="stage-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DC2626" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="ramp-grad" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#DC2626" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#18181B" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      {/* Twin Side LED Monoliths */}
      <rect x="46" y="42" width="110" height="150" rx="6" fill="#0F0F15" stroke="#3F3F46" strokeWidth="2" />
      <rect x="58" y="54" width="86" height="126" fill="url(#stage-glow)" />
      <rect x="484" y="42" width="110" height="150" rx="6" fill="#0F0F15" stroke="#3F3F46" strokeWidth="2" />
      <rect x="496" y="54" width="86" height="126" fill="url(#stage-glow)" />
      {/* Center Entrance Portal */}
      <path d="M180 192 L205 24 L435 24 L460 192 Z" fill="#111118" stroke="#D4AF37" strokeWidth="2.5" />
      <path d="M225 192 L245 64 L395 64 L415 192 Z" fill="#050507" stroke="#DC2626" strokeWidth="2" />
      {/* Center Screen Stripes */}
      <rect x="235" y="34" width="170" height="22" rx="3" fill="#991B1B" />
      <text x="320" y="50" textAnchor="middle" fill="#FDE68A" fontFamily="'Bebas Neue', sans-serif" fontSize="16" letterSpacing="4">
        ARENA WARFARE
      </text>
      {/* Pyro Spark Columns */}
      {[190, 450].map((x) => (
        <g key={x} opacity="0.85">
          <line x1={x} y1="190" x2={x - 10} y2="95" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 6" />
          <line x1={x} y1="190" x2={x + 12} y2="105" stroke="#EF4444" strokeWidth="2" strokeDasharray="3 5" />
        </g>
      ))}
      {/* Entrance Ramp */}
      <polygon points="225,192 415,192 500,274 140,274" fill="url(#ramp-grad)" stroke="#52525B" strokeWidth="1.5" />
      <line x1="255" y1="192" x2="205" y2="274" stroke="#FDE68A" strokeWidth="1.5" opacity="0.6" />
      <line x1="385" y1="192" x2="435" y2="274" stroke="#FDE68A" strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
}

export function WrestlingRingGraphic({ className = 'w-full h-56' }) {
  return (
    <svg viewBox="0 0 600 300" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mat-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1F1F28" />
          <stop offset="100%" stopColor="#0D0D12" />
        </linearGradient>
      </defs>
      {/* Ring Apron */}
      <polygon points="85,175 300,255 515,175 515,215 300,290 85,215" fill="#7F1D1D" stroke="#27272A" strokeWidth="2" />
      <text x="195" y="232" transform="skewY(20)" fill="#FDE68A" fontFamily="'Bebas Neue', sans-serif" fontSize="16" letterSpacing="3">
        RAW IS WAR
      </text>
      {/* Mat Canvas */}
      <polygon points="85,175 300,105 515,175 300,255" fill="url(#mat-grad)" stroke="#52525B" strokeWidth="2" />
      {/* Center Mat Emblem */}
      <ellipse cx="300" cy="178" rx="68" ry="26" fill="#18181F" stroke="#DC2626" strokeWidth="2" />
      <ellipse cx="300" cy="178" rx="48" ry="17" fill="none" stroke="#D4AF37" strokeWidth="1.2" />
      {/* Ring Posts */}
      {[
        { x: 300, y: 105, h: 68 },
        { x: 85, y: 175, h: 72 },
        { x: 515, y: 175, h: 72 },
        { x: 300, y: 255, h: 74 },
      ].map((p, idx) => (
        <g key={idx}>
          <rect x={p.x - 5} y={p.y - p.h} width="10" height={p.h} rx="3" fill="#D4AF37" stroke="#78350F" />
          {/* Turnbuckle Pads */}
          <rect x={p.x - 7} y={p.y - p.h + 10} width="14" height="10" rx="2" fill="#DC2626" />
          <rect x={p.x - 7} y={p.y - p.h + 28} width="14" height="10" rx="2" fill="#18181B" />
          <rect x={p.x - 7} y={p.y - p.h + 46} width="14" height="10" rx="2" fill="#DC2626" />
        </g>
      ))}
      {/* Three Tiers of Ring Ropes */}
      {[14, 32, 50].map((offset, idx) => {
        const color = idx === 1 ? '#E4E4E7' : '#DC2626';
        return (
          <g key={offset} stroke={color} strokeWidth="2.8" opacity="0.92">
            <line x1="300" y1={105 - 68 + offset} x2="85" y2={175 - 72 + offset} />
            <line x1="300" y1={105 - 68 + offset} x2="515" y2={175 - 72 + offset} />
            <line x1="85" y1={175 - 72 + offset} x2="300" y2={255 - 74 + offset} />
            <line x1="515" y1={175 - 72 + offset} x2="300" y2={255 - 74 + offset} />
          </g>
        );
      })}
      {/* Steel Ring Steps */}
      <polygon points="48,215 88,200 100,210 60,226" fill="#52525B" stroke="#A1A1AA" />
      <polygon points="40,228 88,210 100,224 52,242" fill="#3F3F46" stroke="#71717A" />
    </svg>
  );
}

export function SteelCageGraphic({ className = 'w-full h-52' }) {
  return (
    <svg viewBox="0 0 400 240" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="steel-mesh" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 0 8 L 8 0 L 16 8 L 8 16 Z" stroke="#71717A" strokeWidth="1.2" fill="none" />
        </pattern>
      </defs>
      {/* Cage Back & Front Panels */}
      <rect x="44" y="22" width="312" height="170" fill="#0B0B0F" stroke="#A1A1AA" strokeWidth="4" />
      <rect x="44" y="22" width="312" height="170" fill="url(#steel-mesh)" opacity="0.7" />
      {/* Top Steel Crossbar & Padlocks */}
      <rect x="38" y="16" width="324" height="10" rx="2" fill="#3F3F46" stroke="#D4D4D8" strokeWidth="1.5" />
      <line x1="145" y1="22" x2="145" y2="192" stroke="#D4D4D8" strokeWidth="3" />
      <line x1="255" y1="22" x2="255" y2="192" stroke="#D4D4D8" strokeWidth="3" />
      {/* Ring Base Inside Cage */}
      <rect x="34" y="192" width="332" height="28" fill="#7F1D1D" stroke="#DC2626" strokeWidth="2" />
      {/* Crimson Spotlights */}
      <circle cx="95" cy="48" r="18" fill="#DC2626" opacity="0.22" />
      <circle cx="305" cy="48" r="18" fill="#D4AF37" opacity="0.18" />
    </svg>
  );
}

export function LadderGraphic({ className = 'w-28 h-36' }) {
  return (
    <svg viewBox="0 0 140 180" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="metal-rail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#71717A" />
          <stop offset="50%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#52525B" />
        </linearGradient>
      </defs>
      {/* Back Leg */}
      <line x1="78" y1="18" x2="114" y2="168" stroke="#52525B" strokeWidth="6" strokeLinecap="round" />
      {/* Front Rails */}
      <line x1="62" y1="18" x2="26" y2="168" stroke="url(#metal-rail)" strokeWidth="7" strokeLinecap="round" />
      <line x1="80" y1="18" x2="90" y2="168" stroke="url(#metal-rail)" strokeWidth="7" strokeLinecap="round" />
      {/* Top Platform */}
      <rect x="54" y="12" width="34" height="8" rx="2" fill="#D4AF37" />
      {/* Rungs */}
      {[42, 68, 94, 120, 146].map((y, idx) => {
        const leftX = 56 - idx * 7;
        const rightX = 81 + idx * 2;
        return (
          <line
            key={y}
            x1={leftX}
            y1={y}
            x2={rightX}
            y2={y}
            stroke="#D4D4D8"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        );
      })}
      {/* Cross Brace */}
      <line x1="48" y1="100" x2="96" y2="100" stroke="#DC2626" strokeWidth="3" />
    </svg>
  );
}

export function FoldingChairGraphic({ className = 'w-28 h-32' }) {
  return (
    <svg viewBox="0 0 150 150" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Steel Frame */}
      <path d="M36 22 L62 132" stroke="#A1A1AA" strokeWidth="6" strokeLinecap="round" />
      <path d="M108 22 L84 132" stroke="#71717A" strokeWidth="6" strokeLinecap="round" />
      <path d="M46 84 L120 132" stroke="#A1A1AA" strokeWidth="5.5" strokeLinecap="round" />
      {/* Backrest */}
      <rect x="34" y="24" width="76" height="28" rx="4" fill="#18181B" stroke="#D4D4D8" strokeWidth="2.5" />
      <line x1="44" y1="38" x2="100" y2="38" stroke="#DC2626" strokeWidth="2" />
      {/* Seat */}
      <polygon points="44,80 108,80 118,92 38,92" fill="#27272A" stroke="#E4E4E7" strokeWidth="2" />
    </svg>
  );
}

export function ChampionshipBeltGraphic({ tier = 'world', slug = '', className = 'w-full h-36' }) {
  const uid = useId().replace(/:/g, '');
  const resolvedTier =
    slug && String(slug).toLowerCase().includes('cruiserweight')
      ? 'cruiserweight'
      : tier || 'world';

  const goldGrad = `belt-gold-${uid}`;
  const silverGrad = `belt-silver-${uid}`;
  const leatherGrad = `belt-leather-${uid}`;
  const crimsonGrad = `belt-crimson-${uid}`;
  const globeGrad = `belt-globe-${uid}`;
  const whiteLeatherGrad = `belt-white-${uid}`;

  const renderSnapsAndStrap = ({
    strapFill = `url(#${leatherGrad})`,
    trimColor = '#D4AF37',
    jagged = false,
  }) => (
    <g>
      {jagged ? (
        <path
          d="M12 52 L36 46 L72 48 L120 42 L260 42 L310 48 L348 45 L368 54 L364 94 L344 102 L308 98 L260 106 L120 106 L72 98 L34 102 L14 92 Z"
          fill="#261D18"
          stroke="#09090D"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <path
            d="M12 50 Q80 42 190 42 Q300 42 368 50 L368 96 Q300 104 190 104 Q80 104 12 96 Z"
            fill={strapFill}
            stroke="#09090D"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M18 55 Q85 48 190 48 Q295 48 362 55 M18 91 Q85 98 190 98 Q295 98 362 91"
            stroke={trimColor}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.72"
            fill="none"
          />
        </>
      )}
      {/* Brass/Chrome Strap Snap Buttons */}
      {[24, 38, 342, 356].map((x) => (
        <g key={x}>
          <circle cx={x} cy="62" r="3" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="1" />
          <circle cx={x} cy="84" r="3" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="1" />
        </g>
      ))}
    </g>
  );

  const renderWorldBelt = () => (
    <g>
      {renderSnapsAndStrap({ trimColor: '#F59E0B' })}
      {/* 4 Ornate Round Side Plates */}
      {[64, 106, 274, 316].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="73" r="18" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="2.4" />
          <circle cx={cx} cy="73" r="12" fill={`url(#${globeGrad})`} stroke="#78350F" strokeWidth="1.2" />
          <ellipse cx={cx} cy="73" rx="6" ry="12" fill="none" stroke="#FDE68A" strokeWidth="0.9" opacity="0.85" />
          <line x1={cx - 12} y1="73" x2={cx + 12} y2="73" stroke="#FDE68A" strokeWidth="0.9" opacity="0.85" />
          <circle cx={cx} cy="59" r="2.2" fill={`url(#${crimsonGrad})`} />
          <circle cx={cx} cy="87" r="2.2" fill={`url(#${crimsonGrad})`} />
        </g>
      ))}
      {/* Sculpted Winged Eagle Center Plate Backing */}
      <path
        d="M118 50 L138 30 L166 20 L190 12 L214 20 L242 30 L262 50 L256 96 L236 118 L190 132 L144 118 L124 96 Z"
        fill={`url(#${goldGrad})`}
        stroke="#09090D"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Top Crown Banner */}
      <path
        d="M152 28 Q190 16 228 28 L222 39 Q190 30 158 39 Z"
        fill="#0B0B10"
        stroke="#FDE68A"
        strokeWidth="1.4"
      />
      {/* Spread Winged Crest Silhouette */}
      <path
        d="M132 58 L160 44 L174 52 L190 38 L206 52 L220 44 L248 58 L234 74 L212 68 L190 84 L168 68 L146 74 Z"
        fill="#FFFBEB"
        fillOpacity="0.32"
        stroke="#451A03"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Center Celestial Globe */}
      <circle cx="190" cy="76" r="27" fill={`url(#${globeGrad})`} stroke={`url(#${goldGrad})`} strokeWidth="3.5" />
      <ellipse cx="190" cy="76" rx="13" ry="26" fill="none" stroke="#BAE6FD" strokeWidth="1.1" opacity="0.7" />
      <line x1="164" y1="76" x2="216" y2="76" stroke="#BAE6FD" strokeWidth="1.1" opacity="0.7" />
      <line x1="168" y1="64" x2="212" y2="64" stroke="#BAE6FD" strokeWidth="0.9" opacity="0.55" />
      <line x1="168" y1="88" x2="212" y2="88" stroke="#BAE6FD" strokeWidth="0.9" opacity="0.55" />
      {/* Sculpted Championship Nameplate Ribbon */}
      <path
        d="M148 100 Q190 112 232 100 L226 114 Q190 124 154 114 Z"
        fill={`url(#${crimsonGrad})`}
        stroke="#09090D"
        strokeWidth="1.8"
      />
      <text x="190" y="111" textAnchor="middle" fill="#FEF3C7" fontFamily="Impact, sans-serif" fontSize="9.5" letterSpacing="1.8" fontWeight="900">
        WORLD HEAVYWEIGHT
      </text>
      {/* Ruby Gem Accents */}
      {[150, 190, 230].map((gx, i) => (
        <circle key={gx} cx={gx} cy={i === 1 ? 26 : 52} r="3.4" fill={`url(#${crimsonGrad})`} stroke="#09090D" strokeWidth="1" />
      ))}
    </g>
  );

  const renderIntercontinentalBelt = () => (
    <g>
      {renderSnapsAndStrap({ trimColor: '#94A3B8' })}
      {/* 4 Stepped Square-Oval Side Plates */}
      {[64, 108, 272, 316].map((cx) => (
        <g key={cx}>
          <rect x={cx - 17} y="51" width="34" height="44" rx="5" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="2.4" />
          <rect x={cx - 12} y="56" width="24" height="34" rx="3" fill="#18181B" stroke="#FDE68A" strokeWidth="1" />
          <circle cx={cx} cy="73" r="8" fill={`url(#${globeGrad})`} stroke="#D4AF37" strokeWidth="1.2" />
        </g>
      ))}
      {/* Classic Tall Stepped Oval Center Plate */}
      <path
        d="M142 36 Q160 16 190 16 Q220 16 238 36 L246 73 L238 110 Q220 130 190 130 Q160 130 142 110 L134 73 Z"
        fill={`url(#${goldGrad})`}
        stroke="#09090D"
        strokeWidth="3"
      />
      <rect x="148" y="34" width="84" height="78" rx="18" fill="#111116" stroke="#FDE68A" strokeWidth="1.6" />
      {/* Center World Globe & Laurel Brackets */}
      <circle cx="190" cy="68" r="22" fill={`url(#${globeGrad})`} stroke={`url(#${goldGrad})`} strokeWidth="2.6" />
      <path d="M168 68 Q190 54 212 68 M168 68 Q190 82 212 68" stroke="#E0F2FE" strokeWidth="1.1" fill="none" opacity="0.8" />
      <line x1="190" y1="46" x2="190" y2="90" stroke="#E0F2FE" strokeWidth="1.1" opacity="0.7" />
      {/* Gold Top & Bottom Plates */}
      <rect x="158" y="21" width="64" height="14" rx="4" fill={`url(#${crimsonGrad})`} stroke="#09090D" strokeWidth="1.6" />
      <text x="190" y="31" textAnchor="middle" fill="#FEF3C7" fontFamily="Impact, sans-serif" fontSize="8" letterSpacing="1.2">INTERCONTINENTAL</text>
      <rect x="156" y="96" width="68" height="14" rx="4" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="1.6" />
      <text x="190" y="106" textAnchor="middle" fill="#09090D" fontFamily="Impact, sans-serif" fontSize="8" letterSpacing="1.4" fontWeight="900">CHAMPION</text>
    </g>
  );

  const renderCruiserweightBelt = () => (
    <g>
      {renderSnapsAndStrap({ trimColor: '#EF4444' })}
      {[66, 110, 270, 314].map((cx) => (
        <g key={cx}>
          <polygon points={`${cx},52 ${cx + 16},73 ${cx},94 ${cx - 16},73`} fill={`url(#${silverGrad})`} stroke="#09090D" strokeWidth="2.2" />
          <circle cx={cx} cy="73" r="5" fill={`url(#${crimsonGrad})`} stroke="#09090D" strokeWidth="1" />
        </g>
      ))}
      <ellipse cx="190" cy="73" rx="60" ry="48" fill={`url(#${silverGrad})`} stroke="#09090D" strokeWidth="3" />
      <ellipse cx="190" cy="73" rx="48" ry="37" fill="#0B0B10" stroke="#EF4444" strokeWidth="2" />
      <path d="M138 73 L166 54 L176 73 L166 92 Z M242 73 L214 54 L204 73 L214 92 Z" fill={`url(#${silverGrad})`} stroke="#09090D" strokeWidth="1.4" />
      <circle cx="190" cy="73" r="18" fill={`url(#${crimsonGrad})`} stroke="#F4F4F5" strokeWidth="2" />
      <text x="190" y="76" textAnchor="middle" fill="#FFFFFF" fontFamily="Impact, sans-serif" fontSize="9.5" letterSpacing="1.5">VELOCITY</text>
    </g>
  );

  const renderTagBelt = () => (
    <g>
      {renderSnapsAndStrap({ trimColor: '#D97706' })}
      {[64, 108, 272, 316].map((cx) => (
        <g key={cx}>
          <polygon
            points={`${cx - 12},52 ${cx + 12},52 ${cx + 18},73 ${cx + 12},94 ${cx - 12},94 ${cx - 18},73`}
            fill={`url(#${goldGrad})`}
            stroke="#09090D"
            strokeWidth="2.2"
          />
          <circle cx={cx} cy="73" r="7" fill="#18181B" stroke="#FDE68A" strokeWidth="1.2" />
          <circle cx={cx} cy="73" r="3" fill={`url(#${crimsonGrad})`} />
        </g>
      ))}
      {/* Bold Octagonal Tag Center Plate */}
      <polygon
        points="154,20 226,20 250,48 250,98 226,126 154,126 130,98 130,48"
        fill={`url(#${goldGrad})`}
        stroke="#09090D"
        strokeWidth="3"
      />
      <polygon
        points="160,29 220,29 240,52 240,94 220,117 160,117 140,94 140,52"
        fill="#141418"
        stroke="#FCD34D"
        strokeWidth="1.6"
      />
      {/* Twin Pillars + Globe */}
      <rect x="148" y="48" width="12" height="50" rx="2" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="1.2" />
      <rect x="220" y="48" width="12" height="50" rx="2" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="1.2" />
      <circle cx="190" cy="64" r="20" fill={`url(#${globeGrad})`} stroke={`url(#${goldGrad})`} strokeWidth="2.5" />
      <rect x="146" y="88" width="88" height="16" rx="3" fill={`url(#${crimsonGrad})`} stroke="#09090D" strokeWidth="1.5" />
      <text x="190" y="99" textAnchor="middle" fill="#FEF3C7" fontFamily="Impact, sans-serif" fontSize="9.5" letterSpacing="1.6">TAG CHAMPIONS</text>
    </g>
  );

  const renderHardcoreBelt = () => (
    <g>
      {renderSnapsAndStrap({ jagged: true, trimColor: '#F59E0B' })}
      {/* Jagged Side Steel Scraps */}
      {[68, 112, 268, 312].map((cx, i) => (
        <g key={cx}>
          <polygon
            points={`${cx - 16},52 ${cx + 14},48 ${cx + 18},94 ${cx - 14},98`}
            fill={`url(#${silverGrad})`}
            stroke="#09090D"
            strokeWidth="2.4"
          />
          <path d={`M${cx - 8} 55 L${cx + 4} 75 L${cx - 6} 92`} stroke="#09090D" strokeWidth="1.6" />
          <rect x={cx - 14} y={i % 2 === 0 ? 60 : 80} width="28" height="6" fill="#FACC15" stroke="#09090D" strokeWidth="1" transform={`rotate(${i % 2 === 0 ? -10 : 12} ${cx} 73)`} />
        </g>
      ))}
      {/* Shattered Cracked Metallic Center Plate */}
      <polygon
        points="132,36 164,20 185,32 204,18 242,36 254,70 238,116 198,128 186,112 162,126 128,104 124,68"
        fill={`url(#${silverGrad})`}
        stroke="#09090D"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Deep Fracture Crack & Duct Tape Patch */}
      <path d="M185 32 L176 62 L194 80 L186 112" stroke="#09090D" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M142 46 L176 62 M234 52 L194 80" stroke="#18181B" strokeWidth="1.6" />
      <rect x="148" y="42" width="84" height="14" rx="2" fill="#EAB308" stroke="#09090D" strokeWidth="1.6" transform="rotate(-6 190 49)" />
      <text x="190" y="52" textAnchor="middle" fill="#09090D" fontFamily="Impact, sans-serif" fontSize="9.5" letterSpacing="1.8" fontWeight="900" transform="rotate(-6 190 49)">
        HARDCORE
      </text>
      <circle cx="190" cy="86" r="14" fill={`url(#${crimsonGrad})`} stroke="#09090D" strokeWidth="2" />
      <path d="M183 80 L197 92 M197 80 L183 92" stroke="#FEF3C7" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );

  const renderWomensBelt = () => (
    <g>
      {renderSnapsAndStrap({ strapFill: `url(#${whiteLeatherGrad})`, trimColor: '#D4AF37' })}
      {[64, 108, 272, 316].map((cx) => (
        <g key={cx}>
          <polygon points={`${cx},50 ${cx + 16},73 ${cx},96 ${cx - 16},73`} fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="2.2" />
          <circle cx={cx} cy="73" r="6" fill={`url(#${crimsonGrad})`} stroke="#FEF3C7" strokeWidth="1" />
        </g>
      ))}
      {/* Crowned Gold Faceted Center Shield */}
      <path
        d="M144 36 L166 20 L190 30 L214 20 L236 36 L246 73 L228 116 L190 130 L152 116 L134 73 Z"
        fill={`url(#${goldGrad})`}
        stroke="#09090D"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon
        points="190,34 226,56 218,104 190,118 162,104 154,56"
        fill="#181014"
        stroke="#FDE68A"
        strokeWidth="1.6"
      />
      <circle cx="190" cy="72" r="18" fill={`url(#${crimsonGrad})`} stroke={`url(#${goldGrad})`} strokeWidth="2.4" />
      <path d="M178 78 L184 62 L190 70 L196 62 L202 78 Z" fill={`url(#${goldGrad})`} stroke="#09090D" strokeWidth="1" />
      <text x="190" y="106" textAnchor="middle" fill="#FDE68A" fontFamily="Impact, sans-serif" fontSize="8.5" letterSpacing="1.6">SOVEREIGN</text>
    </g>
  );

  return (
    <svg viewBox="0 0 380 146" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={goldGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="22%" stopColor="#FDE68A" />
          <stop offset="52%" stopColor="#D4AF37" />
          <stop offset="80%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={silverGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#D4D4D8" />
          <stop offset="68%" stopColor="#52525B" />
          <stop offset="100%" stopColor="#E4E4E7" />
        </linearGradient>
        <linearGradient id={leatherGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#27272A" />
          <stop offset="50%" stopColor="#09090D" />
          <stop offset="100%" stopColor="#18181B" />
        </linearGradient>
        <linearGradient id={whiteLeatherGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </linearGradient>
        <radialGradient id={crimsonGrad} cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="45%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </radialGradient>
        <radialGradient id={globeGrad} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </radialGradient>
      </defs>

      {resolvedTier === 'world' && renderWorldBelt()}
      {resolvedTier === 'secondary' && renderIntercontinentalBelt()}
      {resolvedTier === 'cruiserweight' && renderCruiserweightBelt()}
      {resolvedTier === 'tag' && renderTagBelt()}
      {resolvedTier === 'hardcore' && renderHardcoreBelt()}
      {resolvedTier === 'womens' && renderWomensBelt()}
      {!['world', 'secondary', 'cruiserweight', 'tag', 'hardcore', 'womens'].includes(resolvedTier) &&
        renderWorldBelt()}
    </svg>
  );
}

export function SuperstarCardArt({
  name = '',
  archetype = 'brawler',
  accentColor = '#DC2626',
  alignment = 'Face',
  imageUrl = null,
  className = 'w-full h-56',
}) {
  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden bg-arena-obsidian ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover object-top"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-arena-black via-transparent to-transparent" />
      </div>
    );
  }

  const initials = getInitials(name);

  return (
    <div
      className={`relative overflow-hidden bg-arena-obsidian flex items-center justify-center ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 28%, ${accentColor}44 0%, #0B0B10 68%)`,
      }}
    >
      {/* Dramatic Arena Light Beams */}
      <div
        className="absolute inset-x-0 top-0 h-full opacity-25"
        style={{
          background: `conic-gradient(from 180deg at 50% 0%, transparent 150deg, ${accentColor} 180deg, transparent 210deg)`,
        }}
      />
      {/* Original Wrestler Silhouette + Archetype Emblem */}
      <svg viewBox="0 0 220 220" className="relative z-10 h-full w-full max-w-[220px]" fill="none">
        {/* Ring Ropes Backdrop */}
        <line x1="0" y1="154" x2="220" y2="154" stroke="#DC2626" strokeWidth="2" opacity="0.35" />
        <line x1="0" y1="170" x2="220" y2="170" stroke="#F4F4F5" strokeWidth="1.5" opacity="0.25" />
        <line x1="0" y1="186" x2="220" y2="186" stroke="#DC2626" strokeWidth="2" opacity="0.35" />

        {/* Muscular Torso Silhouette */}
        <path
          d="M52 220 L62 142 Q66 116 88 108 L94 94 Q88 86 88 70 Q88 46 110 46 Q132 46 132 70 Q132 86 126 94 L132 108 Q154 116 158 142 L168 220 Z"
          fill="#12121A"
          stroke={accentColor}
          strokeWidth="2.2"
        />
        {/* Championship Shoulder Highlight */}
        <path
          d="M72 130 Q110 144 148 130"
          stroke="#D4AF37"
          strokeWidth="2"
          opacity="0.7"
        />
        {/* Monogram Crest */}
        <circle cx="110" cy="166" r="24" fill="#09090D" stroke="#D4AF37" strokeWidth="1.5" />
        <text
          x="110"
          y="174"
          textAnchor="middle"
          fill="#FDE68A"
          fontFamily="'Bebas Neue', sans-serif"
          fontSize="24"
          letterSpacing="2"
        >
          {initials}
        </text>
        {/* Archetype Badge Pill inside SVG */}
        <text
          x="110"
          y="28"
          textAnchor="middle"
          fill="#A1A1AA"
          fontFamily="'Inter', sans-serif"
          fontSize="10"
          letterSpacing="3"
        >
          {archetype.toUpperCase()} • {alignment.toUpperCase()}
        </text>
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-arena-black to-transparent" />
    </div>
  );
}
