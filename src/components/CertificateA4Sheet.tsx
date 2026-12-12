import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Crown, Star, ShieldCheck, Sparkles, QrCode as QrIcon } from 'lucide-react';
import { A4_LANDSCAPE_PX } from '../utils/captureUtils';
import { resolveLightCertificateTheme, CertificateLightThemeSpec } from '../utils/certificatePrintHelper';
import { handleLogoError } from '../utils/centerLogo';
import { resolveTraineePhotoUrl } from '../utils/googleDriveHelper';

export interface CertificateA4SheetProps {
  sheetRef?: React.Ref<HTMLDivElement>;
  scale?: number;
  themeId?: string;
  customAccentColor?: string;
  isEnglish?: boolean;
  certificateType?: 'appreciation' | 'achievement' | 'excellence' | string;
  certificateTitle?: string;
  certificateTitleEn?: string;
  traineeName: string;
  traineeCode?: string;
  traineePhoto?: string;
  showTraineePhoto?: boolean;
  groupName?: string;
  courseName?: string;
  detailsText?: string;
  awardTitle?: string;
  praiseText?: string;
  trainerName?: string;
  managerName?: string;
  serialNumber: string;
  issueDate: string;
  pointsEarned?: number;
  starsCount?: number;
  qrCodeDataUrl?: string;
  verifyUrl?: string;
  centerLogo?: string;
  centerName?: string;
  trainerSignatureUrl?: string;
  managerSignatureUrl?: string;
  sealImageUrl?: string;
  nameStyle?: React.CSSProperties;
  showFlourishes?: boolean;
}

const CornerFiligreeSvg: React.FC<{ color: string; variant: CertificateLightThemeSpec['layoutVariant']; pos: 'tl' | 'tr' | 'bl' | 'br' }> = ({
  color,
  variant,
  pos
}) => {
  const rotate =
    pos === 'tr' ? 'rotate(90deg)' : pos === 'br' ? 'rotate(180deg)' : pos === 'bl' ? 'rotate(270deg)' : 'rotate(0deg)';
  const posStyle: React.CSSProperties = {
    position: 'absolute',
    top: pos.startsWith('t') ? '10px' : undefined,
    bottom: pos.startsWith('b') ? '10px' : undefined,
    left: pos.endsWith('l') ? '10px' : undefined,
    right: pos.endsWith('r') ? '10px' : undefined,
    transform: rotate,
    pointerEvents: 'none',
    zIndex: 12
  };

  if (variant === 'tech_grid') {
    return (
      <svg width="46" height="46" viewBox="0 0 46 46" style={posStyle} fill="none">
        <path d="M2 24V2H24" stroke={color} strokeWidth="3.5" strokeLinecap="square" />
        <circle cx="12" cy="12" r="2.2" fill={color} />
        <circle cx="20" cy="12" r="1.5" fill={color} opacity="0.6" />
        <circle cx="12" cy="20" r="1.5" fill={color} opacity="0.6" />
      </svg>
    );
  }

  if (variant === 'andalusian_star') {
    return (
      <svg width="48" height="48" viewBox="0 0 48 48" style={posStyle} fill="none">
        <path d="M4 28V4H28" stroke={color} strokeWidth="2.5" />
        <g transform="translate(18,18)">
          <rect x="-7" y="-7" width="14" height="14" stroke={color} strokeWidth="1.5" fill="#ffffff" />
          <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" stroke="#d97706" strokeWidth="1.5" fill="none" />
          <circle cx="0" cy="0" r="2.5" fill={color} />
        </g>
      </svg>
    );
  }

  if (variant === 'amethyst_creative') {
    return (
      <svg width="44" height="44" viewBox="0 0 44 44" style={posStyle} fill="none">
        <path d="M16 4L18.5 11.5L26 14L18.5 16.5L16 24L13.5 16.5L6 14L13.5 11.5L16 4Z" fill={color} opacity="0.85" />
        <circle cx="28" cy="24" r="3" fill="#f59e0b" />
        <circle cx="8" cy="28" r="2" fill="#c026d3" />
      </svg>
    );
  }

  if (variant === 'crimson_medallion') {
    return (
      <svg width="48" height="48" viewBox="0 0 48 48" style={posStyle} fill="none">
        <path d="M3 28V3H28" stroke={color} strokeWidth="3" />
        <path d="M8 22V8H22" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="15,9 21,15 15,21 9,15" fill={color} stroke="#f59e0b" strokeWidth="1.2" />
      </svg>
    );
  }

  if (variant === 'rose_blossom') {
    return (
      <svg width="56" height="56" viewBox="0 0 56 56" style={posStyle} fill="none">
        <path d="M4 36V10C4 6.7 6.7 4 10 4H36" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M10 28V14C10 11.8 11.8 10 14 10H28" stroke="#f472b6" strokeWidth="1.5" strokeLinecap="round" />
        <g transform="translate(17,17)">
          <circle cx="0" cy="-6" r="4.2" fill="#f9a8d4" stroke={color} strokeWidth="1.2" />
          <circle cx="5.7" cy="-1.8" r="4.2" fill="#f9a8d4" stroke={color} strokeWidth="1.2" />
          <circle cx="3.5" cy="4.8" r="4.2" fill="#f9a8d4" stroke={color} strokeWidth="1.2" />
          <circle cx="-3.5" cy="4.8" r="4.2" fill="#f9a8d4" stroke={color} strokeWidth="1.2" />
          <circle cx="-5.7" cy="-1.8" r="4.2" fill="#f9a8d4" stroke={color} strokeWidth="1.2" />
          <circle cx="0" cy="0" r="3" fill="#fbbf24" />
        </g>
        <circle cx="32" cy="8" r="2.2" fill="#f472b6" />
        <circle cx="8" cy="32" r="2.2" fill="#f472b6" />
      </svg>
    );
  }

  // Default royal filigree bracket
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" style={posStyle} fill="none">
      <path d="M2 34V6C2 3.8 3.8 2 6 2H34" stroke={color} strokeWidth="2.8" />
      <path d="M8 26V10C8 8.9 8.9 8 10 8H26" stroke={color} strokeWidth="1.4" opacity="0.7" />
      <circle cx="14" cy="14" r="3.5" fill={color} />
      <circle cx="23" cy="8" r="1.8" fill={color} />
      <circle cx="8" cy="23" r="1.8" fill={color} />
    </svg>
  );
};

export const CertificateA4Sheet: React.FC<CertificateA4SheetProps> = ({
  sheetRef,
  scale = 1,
  themeId,
  customAccentColor,
  isEnglish = false,
  certificateType = 'appreciation',
  certificateTitle,
  certificateTitleEn,
  traineeName,
  traineeCode,
  traineePhoto,
  showTraineePhoto = true,
  groupName,
  courseName,
  detailsText,
  awardTitle,
  praiseText,
  trainerName,
  managerName,
  serialNumber,
  issueDate,
  pointsEarned,
  starsCount = 5,
  qrCodeDataUrl: propQrUrl,
  verifyUrl,
  centerLogo = '/icon-512.png',
  centerName = 'مركز النجاح للتدريب والاستشارات',
  trainerSignatureUrl,
  managerSignatureUrl,
  sealImageUrl,
  nameStyle,
  showFlourishes = true
}) => {
  const th = resolveLightCertificateTheme(themeId, customAccentColor);
  const [generatedQr, setGeneratedQr] = useState<string>('');
  const [photoLoaded, setPhotoLoaded] = useState<boolean>(false);
  const [photoError, setPhotoError] = useState<boolean>(false);

  const cleanPhotoUrl = React.useMemo(() => {
    if (!traineePhoto || typeof traineePhoto !== 'string') return '';
    const trimmed = traineePhoto.trim();
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed.length < 5) return '';
    return resolveTraineePhotoUrl(trimmed);
  }, [traineePhoto]);

  useEffect(() => {
    setPhotoLoaded(false);
    setPhotoError(false);
  }, [cleanPhotoUrl]);

  useEffect(() => {
    if (propQrUrl || !verifyUrl) return;
    QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: th.qrDarkHex || '#0f172a',
        light: '#ffffff'
      }
    })
      .then(setGeneratedQr)
      .catch(() => {});
  }, [propQrUrl, verifyUrl, th.qrDarkHex]);

  const effectiveQr = propQrUrl || generatedQr;
  const variant = th.layoutVariant;
  const isVipMat = variant === 'vip_navy_frame';
  const isRoseBlossom = variant === 'rose_blossom';
  const hasTopBanner = ['sapphire_banner', 'amethyst_creative', 'tech_grid'].includes(variant);
  const hasSidePillar = variant === 'emerald_pillar';

  const resolvedTitle = isEnglish
    ? certificateTitleEn ||
      (certificateType === 'excellence'
        ? 'Medal of Excellence'
        : certificateType === 'achievement'
        ? 'Certificate of Completion'
        : 'Certificate of Appreciation')
    : certificateTitle ||
      (certificateType === 'excellence'
        ? 'وسام تميز وتفوق'
        : certificateType === 'achievement'
        ? 'شهادة إتمام وتفوق'
        : 'شهادة شكر وتقدير');

  const resolvedSubEn =
    certificateType === 'excellence'
      ? 'HONORARY MEDAL OF EXCELLENCE'
      : certificateType === 'achievement'
      ? 'CERTIFICATE OF COMPLETION'
      : 'CERTIFICATE OF APPRECIATION & EXCELLENCE';

  const introLine1 = isEnglish
    ? 'Nagah Training & Consulting Administration'
    : certificateType === 'excellence'
    ? 'تمنح إدارة مركز النجاح للتدريب والاستشارات'
    : certificateType === 'appreciation'
    ? 'تتقدم إدارة مركز النجاح للتدريب والاستشارات'
    : 'تشهد إدارة مركز النجاح للتدريب والاستشارات';

  const introLine2 = isEnglish
    ? certificateType === 'excellence'
      ? 'Proudly awards the Honorary Medal of Excellence to:'
      : certificateType === 'appreciation'
      ? 'With sincere appreciation & gratitude to the distinguished trainee:'
      : 'Proudly certifies that the trainee / participant:'
    : certificateType === 'excellence'
    ? 'وسام التميز والريادة والتفوق الاستثنائي إلى المتدرب / المتدربة:'
    : certificateType === 'appreciation'
    ? 'بخالص الشكر والتقدير والامتنان إلى المتدرب / المتدربة:'
    : 'بأن المتدرب / المتدربة قد اجتاز بنجاح وتفوق متطلبات البرنامج التدريبي:';

  const charLen = (traineeName || '').trim().length;
  let autoNamePx = 42;
  if (charLen > 40) autoNamePx = 28;
  else if (charLen > 30) autoNamePx = 32;
  else if (charLen > 22) autoNamePx = 36;
  else if (charLen > 15) autoNamePx = 40;

  const finalNameStyle: React.CSSProperties = nameStyle || {
    fontSize: `${autoNamePx}px`,
    lineHeight: 1.25,
    fontFamily: isEnglish ? "'Georgia', 'Times New Roman', serif" : "'Amiri', 'Cairo', serif",
    color: th.nameColor
  };

  const stars = Math.min(5, Math.max(3, Number(starsCount) || 5));

  return (
    <div
      ref={sheetRef}
      dir={isEnglish ? 'ltr' : 'rtl'}
      className="certificate-print-sheet select-none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: `${A4_LANDSCAPE_PX.width}px`,
        height: `${A4_LANDSCAPE_PX.height}px`,
        padding: isVipMat ? '18px' : '14px',
        background: isVipMat ? th.outerMatBg : '#ffffff',
        boxSizing: 'border-box',
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left',
        color: th.nameColor,
        fontFamily: isEnglish ? "'Georgia', 'Times New Roman', serif" : "'Cairo', 'Tajawal', sans-serif"
      }}
    >
      {/* Main Inner Certificate Frame */}
      <div
        className="w-full h-full relative flex flex-col justify-between overflow-hidden"
        style={{
          background: th.paperGradient,
          border: hasTopBanner
            ? `3px solid ${th.outerBorder}`
            : isVipMat
            ? `4px double ${th.outerBorder}`
            : `7px double ${th.outerBorder}`,
          padding: hasSidePillar ? '22px 48px' : hasTopBanner ? '0px 0px 20px 0px' : '22px 38px',
          boxSizing: 'border-box',
          borderRadius: isRoseBlossom ? '18px' : hasTopBanner ? '10px' : '4px'
        }}
      >
        {/* Emerald Side Pillars */}
        {hasSidePillar && (
          <>
            <div
              className="absolute top-0 bottom-0 right-0 w-[18px] pointer-events-none z-10"
              style={{ background: th.bannerBg, borderLeft: `3px solid ${th.innerBorder}` }}
            />
            <div
              className="absolute top-0 bottom-0 left-0 w-[18px] pointer-events-none z-10"
              style={{ background: th.bannerBg, borderRight: `3px solid ${th.innerBorder}` }}
            />
          </>
        )}

        {/* Inner Architectural Hairline */}
        {!hasSidePillar && !hasTopBanner && (
          <div
            className="absolute pointer-events-none"
            style={{
              inset: '11px',
              border: `1.5px solid ${th.innerBorder}`,
              borderRadius: isRoseBlossom ? '12px' : '2px',
              opacity: isRoseBlossom ? 0.65 : 0.45
            }}
          />
        )}

        {/* Subtle Watermark */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04] z-0 overflow-hidden">
          <img src={centerLogo} alt="" className="w-[330px] h-[330px] object-contain grayscale" />
        </div>

        {/* Distinct SVG Corner Ornaments */}
        {!hasTopBanner && !hasSidePillar && (
          <>
            <CornerFiligreeSvg color={th.rosetteColor} variant={variant} pos="tl" />
            <CornerFiligreeSvg color={th.rosetteColor} variant={variant} pos="tr" />
            <CornerFiligreeSvg color={th.rosetteColor} variant={variant} pos="bl" />
            <CornerFiligreeSvg color={th.rosetteColor} variant={variant} pos="br" />
          </>
        )}
        {(hasTopBanner || hasSidePillar) && (
          <>
            <CornerFiligreeSvg color={th.rosetteColor} variant={variant} pos="bl" />
            <CornerFiligreeSvg color={th.rosetteColor} variant={variant} pos="br" />
          </>
        )}

        {/* 1. HEADER SECTION (Distinct Composition Per Theme) */}
        {hasTopBanner ? (
          <div
            className="relative z-10 w-full flex items-center justify-between px-9 py-4 shrink-0 shadow-md"
            style={{
              background: th.bannerBg,
              color: th.bannerText,
              borderRadius: variant === 'amethyst_creative' ? '0 0 36px 36px' : '0px',
              borderBottom: `3px solid ${th.rosetteColor}`
            }}
          >
            <div className="flex flex-col justify-center leading-tight shrink-0" style={{ textAlign: isEnglish ? 'left' : 'right' }}>
              <span className="text-[12px] font-black tracking-wide" style={{ color: th.bannerText, fontFamily: "'Georgia', serif" }}>
                Nagah
              </span>
              <span className="text-[11px] font-bold" style={{ color: th.bannerText, fontFamily: "'Georgia', serif" }}>
                Training &amp; Consulting
              </span>
              <span className="text-[10px] font-extrabold tracking-widest uppercase mt-0.5" style={{ color: th.bannerSubText }}>
                Nagah-TC
              </span>
            </div>

            <div className="flex flex-col items-center justify-center text-center px-4">
              <div className="flex items-center gap-2">
                {variant === 'amethyst_creative' && <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />}
                <h2
                  className="text-[34px] font-black leading-tight whitespace-nowrap"
                  style={{
                    color: th.bannerText,
                    fontFamily: isEnglish ? "'Georgia', serif" : "'Amiri', 'Cairo', serif"
                  }}
                >
                  {resolvedTitle}
                </h2>
                {variant === 'amethyst_creative' && <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />}
              </div>
              <p className="text-[11px] font-mono tracking-[0.26em] font-bold uppercase mt-1" style={{ color: th.bannerSubText }}>
                {resolvedSubEn}
              </p>
            </div>

            <div className="flex justify-end shrink-0">
              <div
                className="w-[68px] h-[68px] rounded-full overflow-hidden flex items-center justify-center bg-white p-1 shadow-md"
                style={{ border: `3px solid ${th.bannerSubText}` }}
              >
                <img src={centerLogo} alt={centerName} className="w-full h-full object-contain" onError={handleLogoError} />
              </div>
            </div>
          </div>
        ) : (
          <div
            className="relative z-10 w-full flex items-center justify-between pb-3.5 shrink-0"
            style={{ borderBottom: `2px solid ${th.innerBorder}` }}
          >
            <div className="flex flex-col justify-center leading-tight shrink-0" style={{ textAlign: isEnglish ? 'left' : 'right' }}>
              <span className="text-[12px] font-black tracking-wide" style={{ color: th.headerTitle, fontFamily: "'Georgia', serif" }}>
                Nagah
              </span>
              <span className="text-[11px] font-bold" style={{ color: th.headerTitle, fontFamily: "'Georgia', serif" }}>
                Training &amp; Consulting
              </span>
              <span className="text-[10px] font-extrabold tracking-widest uppercase mt-0.5" style={{ color: th.headerSub }}>
                Nagah-TC
              </span>
            </div>

            {/* Center Title Crest / Arch */}
            {isVipMat || variant === 'crimson_medallion' ? (
              <div
                className="flex flex-col items-center justify-center text-center px-10 py-2 shadow-sm"
                style={{
                  background: th.bannerBg,
                  borderRadius: isVipMat ? '999px' : '12px',
                  border: `2px solid #f59e0b`
                }}
              >
                <h2
                  className="text-[31px] font-black leading-tight whitespace-nowrap"
                  style={{
                    color: th.bannerText,
                    fontFamily: isEnglish ? "'Georgia', serif" : "'Amiri', 'Cairo', serif"
                  }}
                >
                  {resolvedTitle}
                </h2>
                <p className="text-[10px] font-mono tracking-[0.24em] font-bold uppercase mt-0.5" style={{ color: th.bannerSubText }}>
                  {resolvedSubEn}
                </p>
              </div>
            ) : isRoseBlossom ? (
              <div
                className="flex flex-col items-center justify-center text-center px-10 py-2 shadow-sm"
                style={{
                  background: customAccentColor
                    ? th.plaqueBg
                    : 'linear-gradient(90deg, #fff1f5 0%, #fce7f3 50%, #fff1f5 100%)',
                  borderRadius: '999px',
                  border: `2px solid ${th.innerBorder}`
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg" style={{ color: th.rosetteColor }}>✿</span>
                  <h2
                    className="text-[32px] font-black leading-tight whitespace-nowrap"
                    style={{
                      color: th.titleText,
                      fontFamily: isEnglish ? "'Georgia', serif" : "'Amiri', 'Cairo', serif"
                    }}
                  >
                    {resolvedTitle}
                  </h2>
                  <span className="text-lg" style={{ color: th.rosetteColor }}>✿</span>
                </div>
                <p className="text-[10px] font-mono tracking-[0.24em] font-bold uppercase mt-0.5" style={{ color: th.titleSub }}>
                  {resolvedSubEn}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center px-6">
                {variant === 'royal_arch' && (
                  <div className="flex items-center gap-1.5 text-[11px] font-black mb-0.5" style={{ color: th.rosetteColor }}>
                    <span>── ✦</span>
                    <Crown className="w-4 h-4 fill-amber-500 text-amber-600" />
                    <span>✦ ──</span>
                  </div>
                )}
                <h2
                  className="text-[35px] font-black leading-tight whitespace-nowrap"
                  style={{
                    color: th.titleText,
                    fontFamily: isEnglish ? "'Georgia', serif" : "'Amiri', 'Cairo', serif"
                  }}
                >
                  {resolvedTitle}
                </h2>
                <p className="text-[11px] font-mono tracking-[0.26em] font-bold uppercase mt-0.5" style={{ color: th.titleSub }}>
                  {resolvedSubEn}
                </p>
              </div>
            )}

            <div className="flex justify-end shrink-0">
              <div
                className="w-[66px] h-[66px] rounded-full overflow-hidden flex items-center justify-center bg-white p-1"
                style={{ border: `2.5px solid ${th.outerBorder}` }}
              >
                <img src={centerLogo} alt={centerName} className="w-full h-full object-contain" onError={handleLogoError} />
              </div>
            </div>
          </div>
        )}

        {/* 2. BODY SECTION (Well-Distributed Spacing Across Whole A4 Height) */}
        <div
          className="relative z-10 flex-1 flex flex-col items-center justify-evenly text-center"
          style={{ padding: hasTopBanner ? '10px 38px 6px 38px' : '6px 24px' }}
        >
          {/* Prestigious Trainee Portrait Badge (Far top-right, perfectly framed, only visible when verified and loaded) */}
          {showTraineePhoto && cleanPhotoUrl && !photoError && (
            <div
              className="absolute z-20 top-1 right-5 flex flex-col items-center pointer-events-none transition-opacity duration-300"
              style={{
                opacity: photoLoaded ? 1 : 0,
                display: photoLoaded ? 'flex' : 'none'
              }}
            >
              <div
                className="w-[72px] h-[86px] rounded-xl overflow-hidden bg-white shadow-md flex items-center justify-center p-0.5"
                style={{
                  border: `2.5px solid ${th.rosetteColor}`,
                  boxShadow: '0 3px 10px rgba(0,0,0,0.1)'
                }}
              >
                <img
                  src={cleanPhotoUrl}
                  alt=""
                  className="w-full h-full object-cover rounded-[9px]"
                  onLoad={() => setPhotoLoaded(true)}
                  onError={() => setPhotoError(true)}
                />
              </div>
            </div>
          )}

          {/* Institution Authority Intro - 2 Distinct Prominent Lines */}
          <div className="flex flex-col items-center justify-center space-y-1 mb-0.5">
            <h4
              className="font-black text-[19px] sm:text-[21px] tracking-wide"
              style={{
                color: th.introText,
                fontFamily: isEnglish ? "'Georgia', serif" : "'Amiri', 'Cairo', serif"
              }}
            >
              {introLine1}
            </h4>
            <p
              className="font-extrabold text-[15px] sm:text-[16px]"
              style={{
                color: th.metaText,
                fontFamily: isEnglish ? "'Georgia', serif" : "'Cairo', sans-serif"
              }}
            >
              {introLine2}
            </p>
          </div>

          {/* Trainee Name & Metadata - Completely Centered & Unobstructed */}
          <div className="flex flex-col items-center justify-center">
            <div
              className="inline-flex items-center justify-center gap-3 px-9 pb-1.5"
              style={{ borderBottom: `3px solid ${th.nameRule}` }}
            >
              {showFlourishes && (
                <span className="text-xl select-none font-serif shrink-0" style={{ color: th.rosetteColor }}>
                  {th.cornerSymbol} ──
                </span>
              )}
              <h2 className="font-black text-center whitespace-nowrap" style={finalNameStyle}>
                <bdi dir="auto">{traineeName}</bdi>
              </h2>
              {showFlourishes && (
                <span className="text-xl select-none font-serif shrink-0" style={{ color: th.rosetteColor }}>
                  ── {th.cornerSymbol}
                </span>
              )}
            </div>

            {(traineeCode || (groupName && groupName.trim())) && (
              <div className="mt-1.5 flex items-center justify-center gap-4 text-[13px] font-bold" style={{ color: th.metaText }}>
                {traineeCode && (
                  <span>
                    {isEnglish ? 'Trainee ID: ' : 'كود المتدرب: '}
                    <strong className="font-mono font-black" style={{ color: th.metaStrong }}>
                      {traineeCode}
                    </strong>
                  </span>
                )}
                {traineeCode && groupName && groupName.trim() && <span style={{ color: th.innerBorder }}>|</span>}
                {groupName && groupName.trim() && (
                  <span>
                    {isEnglish ? 'Group: ' : 'المجموعة: '}
                    <strong style={{ color: th.metaStrong }}>
                      <bdi dir="auto">{groupName}</bdi>
                    </strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Praise Statement */}
          {praiseText && (
            <p className="text-[15.5px] font-bold max-w-[850px] leading-relaxed" style={{ color: th.praiseText }}>
              <bdi dir="auto">{praiseText}</bdi>
            </p>
          )}

          {/* Styled Distinction Plaque (Matches Variant Geometry) */}
          {awardTitle && (
            <div
              className="px-11 py-2.5 text-[17.5px] font-black flex items-center justify-center gap-3 shadow-sm"
              style={{
                background: th.plaqueBg,
                border: `2px solid ${th.plaqueBorder}`,
                color: th.plaqueText,
                borderRadius: variant === 'amethyst_creative' || isVipMat || isRoseBlossom ? '999px' : '10px'
              }}
            >
              {isRoseBlossom ? (
                <Sparkles className="w-5 h-5 text-pink-500 shrink-0" />
              ) : (
                <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              )}
              <bdi dir="auto">{awardTitle}</bdi>
              {isRoseBlossom ? (
                <Sparkles className="w-5 h-5 text-pink-500 shrink-0" />
              ) : (
                <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              )}
            </div>
          )}

          {/* 3-Column Achievement Card Bar */}
          <div className="w-full max-w-[880px] grid grid-cols-3 gap-3.5">
            <div
              className="px-4 py-2.5 flex flex-col items-center justify-center rounded-xl"
              style={{ backgroundColor: th.cardBg, border: `1.5px solid ${th.cardBorder}` }}
            >
              <span className="text-[11px] font-extrabold" style={{ color: th.cardLabel }}>
                {isEnglish ? 'Training Program' : 'الدورة التدريبية'}
              </span>
              <strong className="font-black text-[14.5px] mt-0.5 truncate max-w-full" style={{ color: th.cardValue }}>
                <bdi dir="auto">{courseName || (isEnglish ? 'Accredited Training Program' : 'برنامج التدريب العملي')}</bdi>
              </strong>
            </div>

            <div
              className="px-4 py-2.5 flex flex-col items-center justify-center rounded-xl"
              style={{ backgroundColor: th.cardBg, border: `1.5px solid ${th.cardBorder}` }}
            >
              <span className="text-[11px] font-extrabold" style={{ color: th.cardLabel }}>
                {isEnglish ? 'Assessment & Details' : 'التقييم والاستحقاق'}
              </span>
              <strong className="font-black text-[13.5px] mt-0.5 truncate max-w-full" style={{ color: th.cardValue }}>
                <bdi dir="auto">{detailsText || (isEnglish ? 'Academic Excellence' : 'تميز وتفوق علمي')}</bdi>
              </strong>
            </div>

            <div
              className="px-4 py-2.5 flex flex-col items-center justify-center rounded-xl"
              style={{ backgroundColor: th.cardBg, border: `1.5px solid ${th.cardBorder}` }}
            >
              <span className="text-[11px] font-extrabold" style={{ color: th.cardLabel }}>
                {isEnglish ? 'Rating & Distinction' : 'التقدير والنجوم'}
              </span>
              <div className="flex items-center justify-center gap-2 mt-0.5">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: stars }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  ))}
                </div>
                {pointsEarned !== undefined && pointsEarned > 0 && (
                  <span className="font-mono font-black text-[12px]" style={{ color: th.cardValue }}>
                    +{pointsEarned} {isEnglish ? 'Pts' : 'نقطة'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 3. FOOTER SECTION: SIGNATURES, QR CODE & INTEGRATED INSTITUTION SEAL */}
        <div
          className="relative z-10 grid grid-cols-3 gap-4 pt-3 items-end text-center shrink-0"
          style={{
            borderTop: `2px solid ${th.footerBorder}`,
            margin: hasTopBanner ? '0 36px' : undefined
          }}
        >
          {/* Trainer */}
          <div className="flex flex-col items-center justify-end space-y-1">
            <span className="text-[11px] font-bold" style={{ color: th.footerLabel }}>
              {isEnglish ? 'Course Instructor' : 'المدرب المشرف'}
            </span>
            <p className="font-black text-[14px]" style={{ color: th.footerSign }}>
              {trainerName || (isEnglish ? 'Course Instructor' : 'المحاضر المشرف')}
            </p>
            {trainerSignatureUrl ? (
              <img
                src={trainerSignatureUrl}
                alt="توقيع المدرب"
                className="w-28 h-8 object-contain mx-auto"
                style={{ mixBlendMode: 'multiply' }}
              />
            ) : (
              <div className="w-32 border-b border-slate-300 pt-4 mx-auto" />
            )}
          </div>

          {/* QR & Serial */}
          <div className="flex flex-col items-center justify-end space-y-1">
            {effectiveQr ? (
              <div className="p-1 bg-white rounded-lg shadow-xs" style={{ border: `1.5px solid ${th.innerBorder}` }}>
                <img src={effectiveQr} alt="QR Code" className="w-[54px] h-[54px] object-contain" />
              </div>
            ) : (
              <div className="w-[54px] h-[54px] bg-white border border-slate-200 rounded-lg flex items-center justify-center">
                <QrIcon className="w-6 h-6 text-slate-400" />
              </div>
            )}
            <div className="text-[10px] font-mono font-bold leading-tight" style={{ color: th.footerLabel }}>
              <div>{isEnglish ? 'Serial' : 'التسلسل'}: <span className="font-black">{serialNumber}</span></div>
              <div>{isEnglish ? 'Date' : 'التاريخ'}: {issueDate}</div>
            </div>
          </div>

          {/* Director + Crisp Circular Seal */}
          <div className="flex items-end justify-center gap-4">
            <div className="flex flex-col items-center justify-end space-y-1">
              <span className="text-[11px] font-bold" style={{ color: th.footerLabel }}>
                {isEnglish ? 'Approved by' : 'يعتمد / مدير عام المركز'}
              </span>
              <p className="font-black text-[14px]" style={{ color: th.footerSign }}>
                {isEnglish ? (managerName && (managerName.includes('Mohamed') || managerName.includes('Dr')) ? managerName : 'Dr. M. Ramadan Bkeet') : (managerName || 'د. محمد رمضان بخيت')}
              </p>
              {managerSignatureUrl ? (
                <img
                  src={managerSignatureUrl}
                  alt="توقيع الإدارة"
                  className="w-28 h-8 object-contain mx-auto"
                  style={{ mixBlendMode: 'multiply' }}
                />
              ) : (
                <div className="w-32 border-b border-slate-300 pt-4 mx-auto" />
              )}
            </div>

            {sealImageUrl ? (
              <img
                src={sealImageUrl}
                alt="ختم الاعتماد"
                className="w-[68px] h-[68px] object-contain shrink-0"
                style={{ mixBlendMode: 'multiply' }}
              />
            ) : (
              <div
                className="w-[68px] h-[68px] rounded-full flex flex-col items-center justify-center text-center shrink-0 p-1"
                style={{
                  border: `2px double ${th.rosetteColor}`,
                  background: 'rgba(255,255,255,0.88)',
                  color: th.rosetteColor
                }}
              >
                <ShieldCheck className="w-5 h-5 mb-0.5" />
                <span className="text-[8px] font-black leading-tight">{isEnglish ? 'NAGAH CENTER' : 'مركز النجاح'}</span>
                <span className="text-[6.5px] font-mono font-bold">VERIFIED ★</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
