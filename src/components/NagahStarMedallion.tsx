import React, { useId } from 'react';
import { Sparkles } from 'lucide-react';

interface NagahCrystalOrbProps {
  logoSrc?: string;
  isOpen?: boolean;
  isActiveTool?: boolean;
  handRaised?: boolean;
  /** Diameter of the central transparent logo zone in px */
  size?: number;
}

/**
 * Ultra-compact, 100% transparent floating 3D logo orb.
 * Uses the alpha-transparent cutout PNG (zero white background!) so the page underneath shows straight through.
 * Surrounded by glowing, pulsing, counter-rotating purple/cyan & golden rings.
 * When opened/active, keeps the exact logo slightly scaled with a counter-rotating inner AI sparkle aura.
 */
export const NagahStarMedallion: React.FC<NagahCrystalOrbProps> = ({
  logoSrc = '/logo-transparent.png',
  isOpen = false,
  isActiveTool = false,
  handRaised = false,
  size = 26
}) => {
  const uid = useId().replace(/:/g, '');
  const gradOuter = `nco-outer-${uid}`;
  const gradInner = `nco-inner-${uid}`;
  const resolvedLogo = logoSrc === '/logo.png' ? '/logo-transparent.png' : logoSrc;
  const stageSize = Math.round(size * 1.48);

  return (
    <div
      className="relative flex items-center justify-center pointer-events-none select-none bg-transparent nagah-float-gold motion-reduce:animate-none"
      style={{ width: `${stageSize}px`, height: `${stageSize}px` }}
    >
      {/* Subtle radiant pulsing glow behind the open cutout logo (zero opaque background) */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 rounded-full blur-sm animate-pulse motion-reduce:animate-none transition-colors duration-300 ${
          isActiveTool
            ? 'bg-rose-500/35'
            : handRaised
            ? 'bg-emerald-500/35'
            : isOpen
            ? 'bg-gradient-to-tr from-amber-400/35 via-purple-500/30 to-cyan-400/35'
            : 'bg-gradient-to-tr from-purple-500/25 via-amber-400/25 to-cyan-400/25'
        }`}
      />

      {/* Glowing Counter-Rotating Orbit Rings (Outer Purple/Cyan + Inner Radiant Gold) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full overflow-visible"
        style={{
          filter: isActiveTool
            ? 'drop-shadow(0 0 3px rgba(244,63,94,0.8))'
            : 'drop-shadow(0 0 2.5px rgba(251,191,36,0.75)) drop-shadow(0 0 4px rgba(168,85,247,0.55))'
        }}
      >
        <defs>
          <linearGradient id={gradOuter} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d8b4fe" stopOpacity="1" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={gradInner} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="1" />
            <stop offset="55%" stopColor="#fbbf24" stopOpacity="1" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Outer glowing dashed ring (clockwise) */}
        <g
          className="animate-[spin_10s_linear_infinite] motion-reduce:animate-none"
          style={{ transformOrigin: '20px 20px', transformBox: 'view-box' }}
        >
          <circle
            cx="20"
            cy="20"
            r="18.2"
            fill="none"
            stroke={`url(#${gradOuter})`}
            strokeWidth="1.25"
            strokeDasharray="6 3.5"
            strokeLinecap="round"
          />
          <circle cx="20" cy="1.8" r="1.4" fill="#fef08a" className="animate-pulse motion-reduce:animate-none" />
          <circle cx="20" cy="38.2" r="1.1" fill="#38bdf8" className="animate-pulse motion-reduce:animate-none" />
        </g>

        {/* Inner radiant golden ring (counter-clockwise) */}
        <g
          className="animate-[spin_6.5s_linear_infinite_reverse] motion-reduce:animate-none"
          style={{ transformOrigin: '20px 20px', transformBox: 'view-box' }}
        >
          <circle
            cx="20"
            cy="20"
            r="15"
            fill="none"
            stroke={`url(#${gradInner})`}
            strokeWidth="1.3"
            strokeDasharray="16 6"
            strokeLinecap="round"
          />
          <circle cx="35" cy="20" r="1.3" fill="#fef08a" />
          <circle cx="5" cy="20" r="1.0" fill="#fbbf24" />
        </g>
      </svg>

      {/* Fully transparent logo core — NO white box, NO solid fill, NO blur disc */}
      <div
        className="relative z-10 flex items-center justify-center bg-transparent transition-transform duration-200"
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        {/* Inner AI Sparkle Star rotating counter-clockwise behind/over the logo when open or active */}
        {(isOpen || isActiveTool) && (
          <Sparkles
            aria-hidden="true"
            className={`absolute inset-0 m-auto w-full h-full pointer-events-none animate-[spin_5s_linear_infinite_reverse] motion-reduce:animate-none ${
              isActiveTool
                ? 'text-rose-400/75 drop-shadow-[0_0_6px_rgba(244,63,94,0.85)]'
                : 'text-amber-300/85 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]'
            }`}
          />
        )}

        <img
          src={resolvedLogo}
          alt="النجاح"
          draggable={false}
          className={`relative z-10 w-full h-full object-contain pointer-events-none select-none transition-transform duration-200 ${
            isOpen || isActiveTool ? 'scale-[0.82]' : 'scale-100'
          }`}
          style={{
            filter:
              isActiveTool
                ? 'drop-shadow(0 0 4px rgba(244,63,94,0.7)) drop-shadow(0 1px 2px rgba(15,23,42,0.4))'
                : 'drop-shadow(0 1px 3px rgba(88,28,135,0.45)) drop-shadow(0 0 1px rgba(255,255,255,0.55))'
          }}
        />
      </div>
    </div>
  );
};
