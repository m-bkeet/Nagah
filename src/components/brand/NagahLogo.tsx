import React, { useState, useEffect } from 'react';
import { useCenterProfile } from '../../core/profile/CenterProfileContext';

// ============================================================================
// Official Nagah Brand Logos (النجاح للتدريب والاستشارات)
// Supports dynamic uploaded custom platform logo with real-time app-wide sync
// ============================================================================

export const usePlatformLogo = (): string | null => {
  try {
    const { profileData } = useCenterProfile();
    return profileData.logoUrl;
  } catch {
    return null;
  }
};

export const setCustomPlatformLogo = (logoDataUrl: string | null): void => {
  // Keeping this for backwards compatibility, but actual setting is handled in SystemSettingsView
};

interface LogoProps {
  size?: number | string;
  className?: string;
  withShadow?: boolean;
}

/**
 * Logo A: Official Circular Stamp (ختم النجاح للتدريب)
 * Displays custom uploaded logo if set, or default official SVG vector stamp.
 */
export const NagahCircularLogo: React.FC<LogoProps> = ({
  size = 48,
  className = '',
  withShadow = true,
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;
  const customLogo = usePlatformLogo();

  if (customLogo) {
    return (
      <div
        style={{ width: dimension, height: dimension }}
        className={`relative shrink-0 select-none rounded-full overflow-hidden flex items-center justify-center bg-slate-900 ${
          withShadow ? 'shadow-md border border-amber-500/40' : ''
        } ${className}`}
        title="شعار المنصة الرسمي المعتمد"
      >
        <img
          src={customLogo}
          alt="شعار المنصة"
          className="w-full h-full object-cover rounded-full"
        />
      </div>
    );
  }

  return (
    <div
      style={{ width: dimension, height: dimension }}
      className={`relative shrink-0 select-none rounded-full overflow-hidden flex items-center justify-center bg-white ${
        withShadow ? 'shadow-sm border border-slate-200/80' : ''
      } ${className}`}
      title="النجاح للتدريب والاستشارات — الشعار الدائري الرسمي"
    >
      <svg
        viewBox="0 0 240 240"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Background Pure White */}
        <circle cx="120" cy="120" r="118" fill="#FFFFFF" />

        {/* Outer & Inner Cyan Rings */}
        <circle cx="120" cy="120" r="112" stroke="#00C2CB" strokeWidth="2.5" />
        <circle cx="120" cy="120" r="82" stroke="#00C2CB" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.8" />

        {/* Side Sparkles / Diamonds */}
        <g fill="#00C2CB">
          {/* Left Diamond */}
          <path d="M 28 120 L 33 114 L 38 120 L 33 126 Z" />
          {/* Right Diamond */}
          <path d="M 202 120 L 207 114 L 212 120 L 207 126 Z" />
        </g>

        {/* Curved Paths for Text */}
        <defs>
          {/* Top Arc for English: NGAH T&CN */}
          <path
            id="topTextArc"
            d="M 38 112 A 92 92 0 0 1 202 112"
            fill="none"
          />
          {/* Bottom Arc for Arabic: النجاح للتدريب والاستشارات */}
          <path
            id="bottomTextArc"
            d="M 202 128 A 92 92 0 0 1 38 128"
            fill="none"
          />
        </defs>

        {/* Top English Text: NGAH T&CN in Royal Purple */}
        <text fill="#581C87" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontWeight="900" fontSize="23" letterSpacing="4.5">
          <textPath href="#topTextArc" startOffset="50%" textAnchor="middle">
            N G A H   T &amp; C N
          </textPath>
        </text>

        {/* Center Graphic: Person with Laptop */}
        <g transform="translate(120, 88)">
          {/* Head */}
          <circle cx="0" cy="-22" r="14" fill="#1E293B" />
          {/* Shoulders & Suit */}
          <path d="M -22 14 C -22 0, -14 -8, 0 -8 C 14 -8, 22 0, 22 14 Z" fill="#1E293B" />
          {/* Shirt Collar & Tie */}
          <path d="M -6 -7 L 0 -1 L 6 -7 L 4 3 L -4 3 Z" fill="#FFFFFF" />
          <path d="M -3 -1 L 3 -1 L 2 14 L 0 16 L -2 14 Z" fill="#3B82F6" />

          {/* Laptop Screen Outline */}
          <path d="M -24 -3 L -12 -3 L -8 13 L -28 13 Z" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Laptop / Desk Base */}
          <rect x="-30" y="14" width="60" height="6.5" rx="2" fill="#3B82F6" />
        </g>

        {/* Golden Caring Hands Supporting from below */}
        <g fill="#EDB164">
          {/* Left Hand */}
          <path d="M 52 108 C 50 120, 56 142, 78 158 C 88 166, 94 178, 92 188 C 82 188, 70 178, 62 168 C 46 148, 42 128, 52 108 Z" />
          <path d="M 68 122 C 66 132, 74 150, 92 162 C 86 166, 78 158, 72 146 C 66 136, 64 126, 68 122 Z" opacity="0.9" />

          {/* Right Hand */}
          <path d="M 188 108 C 190 120, 184 142, 162 158 C 152 166, 146 178, 148 188 C 158 188, 170 178, 178 168 C 194 148, 198 128, 188 108 Z" />
          <path d="M 172 122 C 174 132, 166 150, 148 162 C 154 166, 162 158, 168 146 C 174 136, 176 126, 172 122 Z" opacity="0.9" />
        </g>

        {/* Bottom Curved Arabic Text: النجاح للتدريب والاستشارات in Royal Purple */}
        <text fill="#581C87" fontFamily="'Cairo', 'Tajawal', Arial, sans-serif" fontWeight="900" fontSize="19" letterSpacing="0.5">
          <textPath href="#bottomTextArc" startOffset="50%" textAnchor="middle">
            النجاح للتدريب والاستشارات
          </textPath>
        </text>
      </svg>
    </div>
  );
};

/**
 * Logo B: Official Flat Logo with Bottom Banner (لوجو النجاح للتدريب والاستشارات)
 * Exact match with the rectangular base banner containing the Arabic title.
 */
export const NagahFlatLogo: React.FC<LogoProps> = ({
  size = 56,
  className = '',
  withShadow = false,
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      style={{ width: dimension, height: dimension }}
      className={`relative shrink-0 select-none flex items-center justify-center ${
        withShadow ? 'drop-shadow-md' : ''
      } ${className}`}
      title="النجاح للتدريب والاستشارات — الشعار الرسمي"
    >
      <svg
        viewBox="0 0 240 240"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Circular Bounds & Cyan Ring */}
        <circle cx="120" cy="106" r="98" fill="#FFFFFF" />
        <circle cx="120" cy="106" r="94" stroke="#00C2CB" strokeWidth="2.5" />
        <circle cx="120" cy="106" r="68" stroke="#00C2CB" strokeWidth="1" strokeDasharray="5 3" opacity="0.75" />

        {/* Side Sparkles */}
        <g fill="#00C2CB">
          <path d="M 32 106 L 37 101 L 42 106 L 37 111 Z" />
          <path d="M 198 106 L 203 101 L 208 106 L 203 111 Z" />
        </g>

        {/* Arc for English Top Title */}
        <defs>
          <path id="flatTopArc" d="M 46 98 A 80 80 0 0 1 194 98" fill="none" />
        </defs>

        {/* NGAH T&CN in Bold Purple */}
        <text fill="#581C87" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontWeight="900" fontSize="20" letterSpacing="4">
          <textPath href="#flatTopArc" startOffset="50%" textAnchor="middle">
            N G A H   T &amp; C N
          </textPath>
        </text>

        {/* Center Figure & Laptop */}
        <g transform="translate(120, 80)">
          <circle cx="0" cy="-20" r="13" fill="#1E293B" />
          <path d="M -20 12 C -20 0, -12 -6, 0 -6 C 12 -6, 20 0, 20 12 Z" fill="#1E293B" />
          <path d="M -5 -5 L 0 0 L 5 -5 L 3 3 L -3 3 Z" fill="#FFFFFF" />
          <path d="M -2.5 0 L 2.5 0 L 1.8 12 L 0 14 L -1.8 12 Z" fill="#3B82F6" />
          {/* Laptop */}
          <path d="M -22 -2 L -10 -2 L -7 11 L -25 11 Z" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="-26" y="12" width="52" height="6" rx="2" fill="#3B82F6" />
        </g>

        {/* Supporting Hands */}
        <g fill="#EDB164">
          <path d="M 60 98 C 58 108, 64 126, 82 138 C 90 144, 96 154, 94 162 C 86 162, 76 154, 68 146 C 54 130, 50 114, 60 98 Z" />
          <path d="M 180 98 C 182 108, 176 126, 158 138 C 150 144, 144 154, 146 162 C 154 162, 164 154, 172 146 C 186 130, 190 114, 180 98 Z" />
        </g>

        {/* Bottom Rounded Banner with Border */}
        <rect
          x="16"
          y="186"
          width="208"
          height="42"
          rx="12"
          fill="#FFFFFF"
          stroke="#00C2CB"
          strokeWidth="2"
        />

        {/* Arabic Main Text in Royal Purple */}
        <text
          x="120"
          y="214"
          textAnchor="middle"
          fill="#581C87"
          fontFamily="'Cairo', 'Tajawal', sans-serif"
          fontWeight="900"
          fontSize="17.5"
          letterSpacing="0.3"
        >
          النجاح للتدريب والاستشارات
        </text>
      </svg>
    </div>
  );
};

/**
 * Nagah Horizontal Brand Component
 * Composed of the official circular emblem on the right + clean typography on the left (RTL)
 * Perfect for Light Headers, Document Tops, and Mobile Bars.
 */
export const NagahHorizontalBrand: React.FC<{
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}> = ({ className = '', size = 'md', subtitle }) => {
  const iconSize = size === 'sm' ? 36 : size === 'lg' ? 48 : 42;
  const titleSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`} dir="rtl">
      <NagahCircularLogo size={iconSize} withShadow={false} />
      <div className="flex flex-col justify-center">
        <div className="flex items-center gap-1.5">
          <span className={`font-black ${titleSize} tracking-tight text-slate-900 font-sans`}>
            Nagah
          </span>
          <span className="text-[11px] font-bold text-violet-900 bg-violet-50 border border-violet-200/80 px-2 py-0.5 rounded-full">
            النجاح
          </span>
        </div>
        <span className="text-[11px] font-bold text-slate-500 font-sans truncate max-w-[200px]">
          {subtitle || 'النجاح للتدريب والاستشارات'}
        </span>
      </div>
    </div>
  );
};

// Aliases for convenient drop-in usage across all views
export const NagahLogoA = NagahCircularLogo;
export const NagahLogoB = NagahFlatLogo;
