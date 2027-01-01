import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Maximize2,
  Presentation,
  ShieldCheck,
  X,
  Copy
} from 'lucide-react';
import {
  buildA4CertificateStandaloneHtml,
  PortalCertificatePrintInput,
  resolveLightCertificateTheme
} from '../utils/certificatePrintHelper';
import {
  translateCourseToEnglish,
  translateTrainerToEnglish,
  translateHoursToEnglish,
  translateGradeToEnglish,
  transliterateArabicToEnglish
} from '../utils/certificateHelpers';
import { generateQrSvgDataUri } from '../utils/qrHelper';
import {
  formatFileSizeLabel,
  generatePdfSlidePreviews,
  generatePptxSlidePreviews
} from '../utils/wallAttachmentProcessor';
import {
  getWallMediaBlob,
  getWallMediaObjectUrl
} from '../utils/wallLocalCache';

const ResilientSlideImg: React.FC<{
  src: string;
  alt: string;
  onClick?: () => void;
  className?: string;
}> = ({ src, alt, onClick, className }) => {
  const [resolvedSrc, setResolvedSrc] = useState(src);
  const triedCacheRef = useRef(false);

  useEffect(() => {
    setResolvedSrc(src);
    triedCacheRef.current = false;
  }, [src]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      onClick={onClick}
      onError={async () => {
        if (triedCacheRef.current) return;
        triedCacheRef.current = true;
        const cached = await getWallMediaObjectUrl(src);
        if (cached) setResolvedSrc(cached);
      }}
      className={className}
    />
  );
};

export interface WallPostAttachment {
  url: string;
  mediaType: 'image' | 'video' | 'pdf' | 'ppt';
  fileName: string;
  fileSize?: number;
  pageCount?: number;
  slideImages?: string[];
}

export interface WallLightboxState {
  kind: 'image' | 'document' | 'certificate';
  title: string;
  imageUrl?: string;
  attachment?: WallPostAttachment;
  initialSlideIndex?: number;
  certificateHtml?: string;
  verifyUrl?: string;
}

export function buildWallCertificateSrcDoc(cert: PortalCertificatePrintInput): string {
  const sheetHtml = buildA4CertificateStandaloneHtml(cert);
  const isEn = Boolean(cert.isEnglish || cert.language === 'en');
  return `<!doctype html>
<html lang="${isEn ? 'en' : 'ar'}" dir="${isEn ? 'ltr' : 'rtl'}">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700;900&family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 1123px;
    height: 794px;
    overflow: hidden;
    background: #ffffff;
  }
  * { box-sizing: border-box; }
  .certificate-print-sheet {
    width: 1123px !important;
    height: 794px !important;
  }
</style>
</head>
<body>${sheetHtml}</body>
</html>`;
}

export const WallCertificateFrame: React.FC<{
  cert: PortalCertificatePrintInput;
  effectiveCenterLogo: string;
  effectiveCenterName: string;
  verifyFullUrl: string;
  onExpand: (srcDoc: string) => void;
  onCopyVerify: (url: string) => void;
}> = ({
  cert,
  effectiveCenterLogo,
  effectiveCenterName,
  verifyFullUrl,
  onExpand,
  onCopyVerify
}) => {
  const buildSrcDocNow = () => {
    const input: PortalCertificatePrintInput = {
      ...cert,
      logoUrl: cert.logoUrl || effectiveCenterLogo,
      centerName: cert.centerName || effectiveCenterName,
      verifyUrl: verifyFullUrl || cert.verifyUrl
    };
    return buildWallCertificateSrcDoc(input);
  };

  const handleOpenCert = () => {
    onExpand(buildSrcDocNow());
  };

  const isEn = Boolean(cert.isEnglish || cert.language === 'en');
  const th = useMemo(
    () => resolveLightCertificateTheme(cert.templateTheme, cert.customAccentColor),
    [cert.templateTheme, cert.customAccentColor]
  );
  const hasArabicChars = (v: unknown) => /[\u0600-\u06FF]/.test(String(v || ''));

  const isAppreciation =
    cert.type === 'appreciation' ||
    cert.type === 'excellence' ||
    cert.type === 'honor' ||
    cert.certificateType === 'appreciation' ||
    String(cert.grade || '').includes('وسام');

  const isVipMat = th.layoutVariant === 'vip_navy_frame';
  const hasTopBanner = ['sapphire_banner', 'amethyst_creative', 'tech_grid'].includes(th.layoutVariant);
  const hasSidePillar = th.layoutVariant === 'emerald_pillar';
  const isRoseBlossom = th.layoutVariant === 'rose_blossom';

  const displayTitle = isEn
    ? cert.certificateTitleEn ||
      (cert.type === 'excellence' || String(cert.grade || '').includes('وسام')
        ? 'Medal of Excellence'
        : cert.type === 'achievement' || cert.certificateType === 'achievement'
        ? 'Certificate of Completion'
        : 'Certificate of Appreciation')
    : cert.certificateTitle ||
      cert.title ||
      cert.titleArabic ||
      (cert.type === 'excellence' || String(cert.grade || '').includes('وسام')
        ? 'وسام تميز وتفوق'
        : cert.type === 'appreciation' || cert.certificateType === 'appreciation'
        ? 'شهادة شكر وتقدير'
        : 'شهادة إتمام برنامج تدريبي');

  const resolvedSubEn =
    cert.type === 'excellence'
      ? 'HONORARY MEDAL OF EXCELLENCE'
      : cert.type === 'achievement' || cert.certificateType === 'achievement'
      ? 'CERTIFICATE OF COMPLETION'
      : 'CERTIFICATE OF APPRECIATION & EXCELLENCE';

  const displayCenter = cert.centerName || effectiveCenterName || 'النجاح للتدريب والاستشارات';
  const displayLogo = cert.logoUrl || effectiveCenterLogo || '/logo.png';

  const introLine = isEn
    ? cert.type === 'excellence'
      ? 'Nagah Training & Consulting Center proudly awards the Honorary Medal of Excellence to:'
      : isAppreciation
      ? 'Nagah Training & Consulting Center extends sincere appreciation to the distinguished trainee:'
      : 'Nagah Training & Consulting Center proudly certifies that the trainee:'
    : 'تتقدم إدارة مركز النجاح للتدريب والاستشارات بخالص الشكر والتقدير إلى المتدرب:';

  const resolvedTraineeNameDisplay = isEn
    ? (cert.traineeNameEn && !hasArabicChars(cert.traineeNameEn)
        ? cert.traineeNameEn
        : cert.studentNameEn && !hasArabicChars(cert.studentNameEn)
        ? cert.studentNameEn
        : hasArabicChars(cert.traineeName)
        ? transliterateArabicToEnglish(cert.traineeName)
        : cert.traineeName)
    : (cert.traineeName || 'المتدرب المتميز');

  const rawPraise =
    cert.customPraiseEn ||
    cert.customPraise ||
    cert.certificateText ||
    cert.customMessage ||
    '';

  const praiseLine = isEn
    ? (rawPraise && !hasArabicChars(rawPraise)
        ? rawPraise
        : isAppreciation
        ? 'In recognition of outstanding performance, exceptional dedication, and successful evaluations.'
        : 'In recognition of successfully completing all training program requirements and practical assessments with distinction.')
    : (rawPraise ||
        (isAppreciation
          ? 'وذلك تقديراً لأدائه المتميز وتفوقه الاستثنائي واجتيازه التقييمات المقررة، متمنين له دوام التوفيق والنجاح.'
          : 'قد أتم/ت بنجاح متطلبات البرنامج التدريبي التخصصي واجتاز كافة التقييمات العملية بكفاءة.'));

  const rawAward = cert.awardTitle || cert.gradeLabel || cert.grade || '';
  const awardText = rawAward
    ? isEn
      ? (cert.gradeEn && !hasArabicChars(cert.gradeEn)
          ? cert.gradeEn
          : hasArabicChars(rawAward)
          ? translateGradeToEnglish(String(rawAward))
          : String(rawAward))
      : String(rawAward)
    : (isEn ? 'Academic Excellence' : 'تفوق وتميز');

  const resolvedCourseDisplay = isEn
    ? (cert.courseNameEn && !hasArabicChars(cert.courseNameEn)
        ? cert.courseNameEn
        : translateCourseToEnglish(cert.courseName || 'Information & Communication Technology (ICT)'))
    : (cert.courseName || 'البرنامج التدريبي المعتمد');

  const resolvedGroupDisplay = cert.groupName
    ? isEn && hasArabicChars(cert.groupName)
      ? transliterateArabicToEnglish(cert.groupName)
      : cert.groupName
    : '';

  const resolvedDetailsDisplay = isEn
    ? (cert.durationTextEn && !hasArabicChars(cert.durationTextEn)
        ? cert.durationTextEn
        : cert.lectureTitle && !hasArabicChars(cert.lectureTitle)
        ? cert.lectureTitle
        : cert.durationText
        ? translateHoursToEnglish(cert.durationText)
        : awardText)
    : (cert.lectureTitle || cert.durationText || cert.grade || (cert.percentage !== undefined ? `${cert.percentage}%` : 'تفوق وتميز'));

  const trainerLabel = isEn
    ? (cert.trainerNameEn && !hasArabicChars(cert.trainerNameEn)
        ? cert.trainerNameEn
        : cert.trainerName
        ? translateTrainerToEnglish(cert.trainerName)
        : 'Certified Instructor')
    : (cert.trainerName || 'المحاضر المشرف');

  const managerLabel = isEn
    ? (cert.managerName && !hasArabicChars(cert.managerName) ? cert.managerName : 'Dr. M. Ramadan Bkeet')
    : (cert.managerName || 'د. محمد رمضان بخيت');

  const serialDisplay = cert.serialNumber || cert.certificateNumber || cert.id || 'NAGAH-CERT';
  const issueDateDisplay = cert.issueDate || '';
  const stars = Math.min(5, Math.max(3, Number(cert.starsCount) || 5));
  const pointsLabel = cert.pointsEarned
    ? isEn
      ? `+${cert.pointsEarned} Pts`
      : `+${cert.pointsEarned} نقطة تميز`
    : cert.percentage !== undefined
    ? `${cert.percentage}%`
    : isEn
    ? 'Excellence'
    : 'امتياز وتفوق';

  const qrDataUri = useMemo(
    () => generateQrSvgDataUri(verifyFullUrl || cert.verifyUrl || serialDisplay, th.qrDarkHex, '#ffffff'),
    [verifyFullUrl, cert.verifyUrl, serialDisplay, th.qrDarkHex]
  );

  // Proportionally scale the canonical 1123x794 A4 certificate frame to fit any feed container width cleanly
  const stageHostRef = useRef<HTMLDivElement>(null);
  const [cardScale, setCardScale] = useState<number>(0.55);

  useEffect(() => {
    const el = stageHostRef.current;
    if (!el) return;
    const recalc = () => {
      const w = el.clientWidth;
      if (w > 40) {
        setCardScale(w / 1123);
      }
    };
    recalc();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(recalc);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', recalc);
    return () => window.removeEventListener('resize', recalc);
  }, []);

  const nameLen = String(resolvedTraineeNameDisplay || '').trim().length;
  const namePx = cert.traineePhoto
    ? nameLen > 30 ? 27 : 34
    : nameLen > 32 ? 29 : nameLen > 22 ? 34 : 38;
  const titleFont = isEn ? "'Georgia', 'Times New Roman', serif" : "'Amiri', 'Cairo', serif";
  const bodyFont = isEn ? "'Georgia', 'Times New Roman', serif" : "'Cairo', 'Tajawal', sans-serif";

  return (
    <div className="px-3 sm:px-4 pb-3 space-y-2.5">
      <div
        ref={stageHostRef}
        dir="ltr"
        onClick={handleOpenCert}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenCert();
          }
        }}
        title={isEn ? 'Click to enlarge certificate' : 'اضغط لعرض الشهادة الأصلية بالحجم الكامل'}
        className="group relative w-full aspect-[1123/794] rounded-2xl overflow-hidden border border-amber-400/70 dark:border-amber-500/45 bg-white shadow-md hover:shadow-xl cursor-pointer transition-shadow select-none"
        style={{ colorScheme: 'light' }}
      >
        {/* Proportionally Scaled Canonical 1123x794 A4 Landscape Certificate Sheet */}
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          style={{
            width: '1123px',
            height: '794px',
            transform: `scale(${cardScale})`,
            transformOrigin: 'top left',
            position: 'absolute',
            top: 0,
            left: 0,
            padding: isVipMat ? '14px' : '12px',
            background: isVipMat ? th.outerMatBg : '#ffffff',
            boxSizing: 'border-box',
            fontFamily: bodyFont
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              border: hasTopBanner ? `3px solid ${th.outerBorder}` : `6px double ${th.outerBorder}`,
              borderRadius: isRoseBlossom ? '18px' : '4px',
              background: th.paperGradient,
              color: th.nameColor,
              padding: hasSidePillar ? '18px 42px' : '20px 34px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textAlign: 'center',
              position: 'relative',
              boxSizing: 'border-box',
              overflow: 'hidden'
            }}
          >
            {hasSidePillar ? (
              <>
                <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: '16px', background: th.bannerBg, borderLeft: `3px solid ${th.innerBorder}` }} />
                <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '16px', background: th.bannerBg, borderRight: `3px solid ${th.innerBorder}` }} />
              </>
            ) : (
              <div style={{ position: 'absolute', inset: '10px', border: `1.5px solid ${th.innerBorder}`, borderRadius: isRoseBlossom ? '12px' : '2px', opacity: 0.55, pointerEvents: 'none' }} />
            )}

            {/* Corner ornaments */}
            <div style={{ position: 'absolute', top: '8px', right: hasSidePillar ? '24px' : '12px', fontSize: '20px', color: th.rosetteColor }}>{th.cornerSymbol}</div>
            <div style={{ position: 'absolute', top: '8px', left: hasSidePillar ? '24px' : '12px', fontSize: '20px', color: th.rosetteColor }}>{th.cornerSymbol}</div>
            <div style={{ position: 'absolute', bottom: '8px', right: hasSidePillar ? '24px' : '12px', fontSize: '20px', color: th.rosetteColor }}>{th.cornerSymbol}</div>
            <div style={{ position: 'absolute', bottom: '8px', left: hasSidePillar ? '24px' : '12px', fontSize: '20px', color: th.rosetteColor }}>{th.cornerSymbol}</div>

            {/* Header */}
            {hasTopBanner ? (
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  background: th.bannerBg,
                  color: th.bannerText,
                  padding: '12px 26px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: th.layoutVariant === 'amethyst_creative' ? '14px 14px 28px 28px' : '4px',
                  boxShadow: '0 4px 14px rgba(15,23,42,0.12)'
                }}
              >
                <div style={{ textAlign: isEn ? 'left' : 'right', fontFamily: 'Georgia, serif', fontSize: '11px', fontWeight: 900, lineHeight: 1.35, color: th.bannerText }}>
                  <div>Nagah</div>
                  <div>Training &amp; Consulting</div>
                  <div style={{ color: th.bannerSubText }}>Nagah-TC</div>
                </div>
                <div style={{ textAlign: 'center', padding: '0 14px' }}>
                  <h4 style={{ margin: 0, fontSize: '31px', fontWeight: 900, color: th.bannerText, fontFamily: titleFont, lineHeight: 1.15 }}>
                    {displayTitle}
                  </h4>
                  <div style={{ fontSize: '10px', letterSpacing: '2.8px', fontWeight: 800, color: th.bannerSubText, marginTop: '3px', fontFamily: 'monospace' }}>
                    {resolvedSubEn}
                  </div>
                </div>
                <img
                  src={displayLogo}
                  alt={displayCenter}
                  onError={(e) => { e.currentTarget.src = '/icon-512.png'; }}
                  style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'contain', background: '#ffffff', padding: '4px', border: `3px solid ${th.bannerSubText}` }}
                />
              </div>
            ) : (
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: `2px solid ${th.innerBorder}`,
                  paddingBottom: '10px'
                }}
              >
                <div style={{ textAlign: isEn ? 'left' : 'right', fontFamily: 'Georgia, serif', fontSize: '11px', fontWeight: 900, lineHeight: 1.35, color: th.headerTitle }}>
                  <div>Nagah</div>
                  <div>Training &amp; Consulting</div>
                  <div style={{ color: th.headerSub }}>Nagah-TC</div>
                </div>
                <div
                  style={{
                    textAlign: 'center',
                    ...(isVipMat
                      ? { background: th.bannerBg, padding: '8px 34px', borderRadius: '999px', border: '2px solid #f59e0b' }
                      : th.layoutVariant === 'crimson_medallion'
                      ? { background: th.bannerBg, padding: '8px 36px', borderRadius: '8px', border: '2px solid #f59e0b' }
                      : isRoseBlossom
                      ? { background: 'linear-gradient(90deg, #fff1f5 0%, #fce7f3 50%, #fff1f5 100%)', padding: '8px 36px', borderRadius: '999px', border: `2px solid ${th.innerBorder}` }
                      : {})
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      fontSize: '31px',
                      fontWeight: 900,
                      color: isVipMat || th.layoutVariant === 'crimson_medallion' ? th.bannerText : th.titleText,
                      fontFamily: titleFont,
                      lineHeight: 1.15
                    }}
                  >
                    {isRoseBlossom ? `✿ ${displayTitle} ✿` : displayTitle}
                  </h4>
                  <div
                    style={{
                      fontSize: '10px',
                      letterSpacing: '2.5px',
                      fontWeight: 800,
                      color: isVipMat || th.layoutVariant === 'crimson_medallion' ? th.bannerSubText : th.titleSub,
                      marginTop: '2px',
                      fontFamily: 'monospace'
                    }}
                  >
                    {resolvedSubEn}
                  </div>
                </div>
                <img
                  src={displayLogo}
                  alt={displayCenter}
                  onError={(e) => { e.currentTarget.src = '/icon-512.png'; }}
                  style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'contain', background: '#ffffff', padding: '3px', border: `2px solid ${th.outerBorder}` }}
                />
              </div>
            )}

            {/* Main Body */}
            <div style={{ position: 'relative', zIndex: 2, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', alignItems: 'center', padding: '6px 20px' }}>
              {cert.traineePhoto && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '18px', width: '100%', maxWidth: '760px' }}>
                  <div style={{ flex: 1, height: '1.5px', background: `linear-gradient(${isEn ? 'to right' : 'to left'}, transparent, ${th.innerBorder})`, opacity: 0.65 }} />
                  <div style={{ width: '78px', height: '78px', borderRadius: '50%', padding: '3px', background: `linear-gradient(135deg, ${th.rosetteColor}, #f59e0b, ${th.innerBorder})`, boxShadow: '0 6px 16px rgba(15,23,42,0.16)', flexShrink: 0 }}>
                    <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', border: '2px solid #ffffff', background: '#ffffff' }}>
                      <img
                        src={cert.traineePhoto}
                        alt=""
                        className="w-full h-full object-cover object-top"
                        onError={(e) => {
                          const row = e.currentTarget.parentElement?.parentElement?.parentElement;
                          if (row) (row as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  </div>
                  <div style={{ flex: 1, height: '1.5px', background: `linear-gradient(${isEn ? 'to left' : 'to right'}, transparent, ${th.innerBorder})`, opacity: 0.65 }} />
                </div>
              )}

              <p style={{ margin: 0, fontSize: cert.traineePhoto ? '14.5px' : '16px', fontWeight: 800, color: th.introText }}>
                {introLine}
              </p>

              <div>
                <div style={{ fontSize: `${namePx}px`, fontWeight: 900, fontFamily: titleFont, color: th.nameColor, borderBottom: `3px solid ${th.nameRule}`, display: 'inline-block', margin: '0 auto', padding: '2px 38px', maxWidth: '920px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {resolvedTraineeNameDisplay}
                </div>
                {(cert.traineeCode || resolvedGroupDisplay) && (
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: th.metaText, marginTop: '5px' }}>
                    {cert.traineeCode ? (
                      <>
                        {isEn ? 'Trainee ID' : 'كود المتدرب'}: <strong style={{ color: th.metaStrong, fontFamily: 'monospace' }}>{cert.traineeCode}</strong>
                      </>
                    ) : null}
                    {cert.traineeCode && resolvedGroupDisplay ? '  |  ' : null}
                    {resolvedGroupDisplay ? (
                      <>
                        {isEn ? 'Group' : 'المجموعة'}: <strong style={{ color: th.metaStrong }}>{resolvedGroupDisplay}</strong>
                      </>
                    ) : null}
                  </div>
                )}
              </div>

              <p style={{ margin: '0 auto', maxWidth: '820px', fontSize: cert.traineePhoto ? '14px' : '15px', fontWeight: 700, lineHeight: 1.65, color: th.praiseText, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {praiseLine}
              </p>

              {awardText && (
                <div
                  style={{
                    margin: '0 auto',
                    padding: '7px 36px',
                    border: `2px solid ${th.plaqueBorder}`,
                    background: th.plaqueBg,
                    fontSize: '16px',
                    fontWeight: 900,
                    color: th.plaqueText,
                    display: 'inline-block',
                    maxWidth: '840px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    borderRadius: th.layoutVariant === 'amethyst_creative' || isVipMat || isRoseBlossom ? '999px' : '6px',
                    boxShadow: '0 3px 10px rgba(0,0,0,0.06)'
                  }}
                >
                  {isRoseBlossom ? '✿' : '★'} &nbsp; {awardText} &nbsp; {isRoseBlossom ? '✿' : '★'}
                </div>
              )}

              <div style={{ margin: '0 auto', width: '100%', maxWidth: '860px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                <div style={{ padding: '7px 12px', border: `1.5px solid ${th.cardBorder}`, background: th.cardBg, borderRadius: '10px', minWidth: 0 }}>
                  <div style={{ fontSize: '10.5px', color: th.cardLabel, fontWeight: 800 }}>{isEn ? 'Training Program' : 'الدورة التدريبية'}</div>
                  <div style={{ fontSize: '13.5px', color: th.cardValue, fontWeight: 900, marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{resolvedCourseDisplay}</div>
                </div>
                <div style={{ padding: '7px 12px', border: `1.5px solid ${th.cardBorder}`, background: th.cardBg, borderRadius: '10px', minWidth: 0 }}>
                  <div style={{ fontSize: '10.5px', color: th.cardLabel, fontWeight: 800 }}>{isEn ? 'Assessment & Details' : 'التفاصيل والاستحقاق'}</div>
                  <div style={{ fontSize: '12.5px', color: th.cardValue, fontWeight: 900, marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{resolvedDetailsDisplay}</div>
                </div>
                <div style={{ padding: '7px 12px', border: `1.5px solid ${th.cardBorder}`, background: th.cardBg, borderRadius: '10px', minWidth: 0 }}>
                  <div style={{ fontSize: '10.5px', color: th.cardLabel, fontWeight: 800 }}>{isEn ? 'Rating & Distinction' : 'التقييم والتميز'}</div>
                  <div style={{ fontSize: '13.5px', color: '#f59e0b', fontWeight: 900, marginTop: '2px' }}>
                    {'★'.repeat(stars)}{' '}
                    <span style={{ fontSize: '11px', color: th.cardValue, marginInlineStart: '4px' }}>{pointsLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ position: 'relative', zIndex: 2, display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', alignItems: 'end', paddingTop: '9px', borderTop: `2px solid ${th.footerBorder}` }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: th.footerLabel, fontWeight: 700 }}>{isEn ? 'Course Instructor' : 'المدرب المشرف'}</div>
                <div style={{ fontSize: '13.5px', fontWeight: 900, color: th.footerSign, marginTop: '2px' }}>{trainerLabel}</div>
                {cert.trainerSignatureUrl ? (
                  <img src={cert.trainerSignatureUrl} alt="" style={{ height: '28px', margin: '3px auto 0', objectFit: 'contain', mixBlendMode: 'multiply' }} />
                ) : (
                  <div style={{ width: '110px', borderBottom: '1px solid #cbd5e1', margin: '14px auto 0' }} />
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                {qrDataUri && (
                  <img src={qrDataUri} alt="QR" style={{ width: '54px', height: '54px', background: '#fff', padding: '2px', border: `1.5px solid ${th.innerBorder}`, borderRadius: '6px' }} />
                )}
                <div style={{ fontSize: '10px', color: th.footerLabel, fontWeight: 700, fontFamily: 'monospace' }}>
                  {serialDisplay}{issueDateDisplay ? ` • ${issueDateDisplay}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '14px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: th.footerLabel, fontWeight: 700 }}>{isEn ? 'Approved by' : 'يعتمد / مدير عام المركز'}</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 900, color: th.footerSign, marginTop: '2px' }}>{managerLabel}</div>
                  {cert.signatureImageUrl ? (
                    <img src={cert.signatureImageUrl} alt="" style={{ height: '28px', margin: '3px auto 0', objectFit: 'contain', mixBlendMode: 'multiply' }} />
                  ) : (
                    <div style={{ width: '110px', borderBottom: '1px solid #cbd5e1', margin: '14px auto 0' }} />
                  )}
                </div>
                {cert.sealImageUrl ? (
                  <img src={cert.sealImageUrl} alt="Seal" style={{ width: '62px', height: '62px', objectFit: 'contain', mixBlendMode: 'multiply' }} />
                ) : (
                  <div style={{ width: '62px', height: '62px', borderRadius: '50%', border: `2px dashed ${th.rosetteColor}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.85)' }}>
                    <span style={{ fontSize: '17px', color: th.rosetteColor, lineHeight: 1 }}>{th.cornerSymbol}</span>
                    <span style={{ fontSize: '8px', color: th.footerLabel, fontWeight: 900, marginTop: '2px' }}>{isEn ? 'VERIFIED' : 'معتمد'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Floating Top-Left Verified Pill + Hover Enlarge Pill */}
        <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-black shadow-sm backdrop-blur-xs">
            <ShieldCheck className="w-3 h-3" />
            <span>{isEn ? 'Verified' : 'معتمدة'}</span>
          </span>
        </div>

        <div className="absolute bottom-2.5 left-2.5 z-10 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/88 text-white text-[11px] font-bold shadow">
            <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
            <span>{isEn ? 'View Full' : 'عرض الشهادة'}</span>
          </span>
        </div>
      </div>

      {/* Compact Official Verification Row */}
      <div
        dir={isEn ? 'ltr' : 'rtl'}
        className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px]"
      >
        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="font-mono">
            {cert.serialNumber ? `ID: ${cert.serialNumber}` : isEn ? 'Verified' : 'موثقة'}
          </span>
          {cert.issueDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-slate-400 font-mono">{cert.issueDate}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleOpenCert}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
            <span>{isEn ? 'Enlarge' : 'عرض الشهادة'}</span>
          </button>
          {verifyFullUrl && (
            <>
              <a
                href={cert.verifyUrl}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span>{isEn ? 'Verify' : 'تحقق'}</span>
              </a>
              <button
                type="button"
                onClick={() => onCopyVerify(verifyFullUrl)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                title={isEn ? 'Copy verification link' : 'نسخ رابط التوثيق'}
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const WallDocumentFlipper: React.FC<{
  attachment: WallPostAttachment;
  onExpand: (slideIndex: number, resolvedAttachment?: WallPostAttachment) => void;
}> = ({ attachment, onExpand }) => {
  const initialSlides = Array.isArray(attachment.slideImages) ? attachment.slideImages : [];
  const [lazySlides, setLazySlides] = useState<string[]>(initialSlides);
  const [lazyPageCount, setLazyPageCount] = useState<number>(attachment.pageCount || initialSlides.length || 1);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [slideIdx, setSlideIdx] = useState<number>(0);

  useEffect(() => {
    setLazySlides(Array.isArray(attachment.slideImages) ? attachment.slideImages : []);
    setLazyPageCount(attachment.pageCount || attachment.slideImages?.length || 1);
  }, [attachment.url, attachment.slideImages, attachment.pageCount]);

  // Auto-extract Slide 1 cover & all slide previews if post was uploaded without pre-rendered slides
  useEffect(() => {
    if (lazySlides.length > 0 || !attachment.url) return;
    let cancelled = false;
    setIsExtracting(true);
    const loadBlobWithCacheFallback = async (): Promise<Blob> => {
      try {
        const res = await fetch(attachment.url);
        if (res.ok) return await res.blob();
      } catch {}
      const cached = await getWallMediaBlob(attachment.url);
      if (cached) return cached;
      throw new Error('fetch failed');
    };

    loadBlobWithCacheFallback()
      .then(async (blob) => {
        const file = new File([blob], attachment.fileName || 'presentation.pptx', { type: blob.type });
        const previews =
          attachment.mediaType === 'ppt'
            ? await generatePptxSlidePreviews(file, 15)
            : await generatePdfSlidePreviews(file, 15);
        if (!cancelled && previews.slideImages.length > 0) {
          setLazySlides(previews.slideImages);
          setLazyPageCount(previews.pageCount || previews.slideImages.length);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsExtracting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attachment.url, attachment.fileName, attachment.mediaType, lazySlides.length]);

  const slides = lazySlides;
  const totalCount = slides.length > 0 ? slides.length : lazyPageCount;
  const isPpt = attachment.mediaType === 'ppt';
  const resolvedAttachment: WallPostAttachment = {
    ...attachment,
    pageCount: lazyPageCount,
    slideImages: slides
  };

  const safeIdx = Math.min(Math.max(0, slideIdx), Math.max(0, slides.length - 1));
  const currentImg = slides[safeIdx];

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
      {/* Slide / Page Cover Flipper Stage (Proportional 16:10 frame matching video cards) */}
      <div className="relative w-full aspect-[16/10] bg-slate-900 flex items-center justify-center overflow-hidden">
        {currentImg ? (
          <ResilientSlideImg
            src={currentImg}
            alt={`${attachment.fileName} - ${safeIdx + 1}`}
            onClick={() => onExpand(safeIdx, resolvedAttachment)}
            className="w-full h-full object-contain mx-auto cursor-pointer select-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-300 px-4 text-center">
            {isPpt ? (
              <Presentation className="w-10 h-10 text-orange-400" />
            ) : (
              <FileText className="w-10 h-10 text-rose-400" />
            )}
            <span className="text-xs font-bold line-clamp-1">{attachment.fileName}</span>
            {isExtracting && (
              <span className="text-[11px] text-amber-300 font-bold">جاري عرض الشريحة الأولى...</span>
            )}
          </div>
        )}

        {/* Top-left Page / Slide Badge */}
        <div
          dir="ltr"
          className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[11px] font-mono font-bold backdrop-blur-sm"
        >
          {safeIdx + 1} / {Math.max(slides.length, totalCount)}
        </div>

        {/* Top-right Expand Button */}
        {slides.length > 0 && (
          <button
            type="button"
            onClick={() => onExpand(safeIdx, resolvedAttachment)}
            title="فتح العرض مكبراً"
            className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-white backdrop-blur-sm cursor-pointer transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}

        {/* Prev / Next Overlay Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev > 0 ? prev - 1 : slides.length - 1))}
              aria-label="الشريحة السابقة"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white flex items-center justify-center shadow-lg cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev < slides.length - 1 ? prev + 1 : 0))}
              aria-label="الشريحة التالية"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white flex items-center justify-center shadow-lg cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Facebook-style Document Strip Footer */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-black text-[11px] ${
              isPpt
                ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
            }`}
          >
            {isPpt ? <Presentation className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900 dark:text-white truncate">
              {attachment.fileName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span>{isPpt ? 'عرض PowerPoint' : 'مستند PDF'}</span>
              <span>·</span>
              <span className="font-mono">
                {lazyPageCount || slides.length || 1} {isPpt ? 'شريحة' : 'صفحة'}
              </span>
              {attachment.fileSize ? (
                <>
                  <span>·</span>
                  <span className="font-mono" dir="ltr">
                    {formatFileSizeLabel(attachment.fileSize)}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {slides.length > 0 && (
            <button
              type="button"
              onClick={() => onExpand(safeIdx, resolvedAttachment)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              تصفح
            </button>
          )}
          {attachment.url && (
            <a
              href={attachment.url}
              download={attachment.fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export const WallLightboxModal: React.FC<{
  lightbox: WallLightboxState | null;
  onClose: () => void;
}> = ({ lightbox, onClose }) => {
  const [slideIdx, setSlideIdx] = useState<number>(0);

  useEffect(() => {
    setSlideIdx(lightbox?.initialSlideIndex || 0);
  }, [lightbox]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (lightbox.kind === 'document' && lightbox.attachment?.slideImages?.length) {
        const len = lightbox.attachment.slideImages.length;
        if (e.key === 'ArrowLeft') setSlideIdx((p) => (p < len - 1 ? p + 1 : 0));
        if (e.key === 'ArrowRight') setSlideIdx((p) => (p > 0 ? p - 1 : len - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, onClose]);

  if (!lightbox) return null;

  const slides = lightbox.attachment?.slideImages || [];
  const safeSlide = Math.min(Math.max(0, slideIdx), Math.max(0, slides.length - 1));

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/90 backdrop-blur-md flex flex-col p-3 sm:p-6"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-3 pb-3 text-white max-w-6xl w-full mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex items-center gap-2.5">
          <h3 className="text-sm sm:text-base font-black truncate">{lightbox.title}</h3>
          {lightbox.kind === 'document' && slides.length > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-white/15 text-xs font-mono shrink-0" dir="ltr">
              {safeSlide + 1} / {slides.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {lightbox.attachment?.url && (
            <a
              href={lightbox.attachment.url}
              download={lightbox.attachment.fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>تحميل</span>
            </a>
          )}
          {lightbox.verifyUrl && (
            <a
              href={lightbox.verifyUrl}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>التحقق الرسمي</span>
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Viewer Stage */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center relative max-w-6xl w-full mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {lightbox.kind === 'image' && lightbox.imageUrl && (
          <ResilientSlideImg
            src={lightbox.imageUrl}
            alt={lightbox.title}
            className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
          />
        )}

        {lightbox.kind === 'document' && slides.length > 0 && (
          <div className="relative w-full h-full flex items-center justify-center">
            <ResilientSlideImg
              src={slides[safeSlide]}
              alt={`${lightbox.title} - ${safeSlide + 1}`}
              className="max-w-full max-h-full object-contain rounded-xl shadow-2xl bg-white"
            />
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p > 0 ? p - 1 : slides.length - 1))}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white flex items-center justify-center shadow-xl cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p < slides.length - 1 ? p + 1 : 0))}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white flex items-center justify-center shadow-xl cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
        )}

        {lightbox.kind === 'certificate' && lightbox.certificateHtml && (
          <FullscreenScaledCertIframe srcDoc={lightbox.certificateHtml} title={lightbox.title} />
        )}
      </div>
    </div>
  );
};

export const FullscreenScaledCertIframe: React.FC<{ srcDoc: string; title: string }> = ({ srcDoc, title }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(() => {
    if (typeof window === 'undefined') return 0.65;
    const availW = Math.max(280, window.innerWidth - 48);
    const availH = Math.max(240, window.innerHeight - 160);
    return Math.max(0.25, Math.min(availW / 1123, availH / 794, 1));
  });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const recalc = () => {
      const parentRect = el.parentElement?.getBoundingClientRect();
      const rawW = el.clientWidth || parentRect?.width || (typeof window !== 'undefined' ? window.innerWidth - 48 : 800);
      const rawH = el.clientHeight || parentRect?.height || 0;
      const fallbackH = typeof window !== 'undefined' ? Math.max(300, Math.round(window.innerHeight * 0.7)) : 560;
      // Guard against shrink-wrapped flex ancestors collapsing clientHeight to min-h
      const h = rawH > 320 ? rawH : Math.max(rawH, fallbackH);
      const w = Math.max(260, rawW);
      const s = Math.min(w / 1123, h / 794, 1);
      if (Number.isFinite(s) && s > 0.1) setScale(s);
    };
    recalc();
    const raf = typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame(recalc) : 0;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(recalc);
      ro.observe(el);
      if (el.parentElement) ro.observe(el.parentElement);
      return () => {
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect();
      };
    }
    window.addEventListener('resize', recalc);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', recalc);
    };
  }, [srcDoc]);

  return (
    <div ref={wrapRef} dir="ltr" className="w-full h-full min-h-[260px] flex items-center justify-center overflow-hidden">
      <div
        dir="ltr"
        className="relative rounded-xl overflow-hidden shadow-2xl bg-white shrink-0"
        style={{
          width: `${Math.round(1123 * scale)}px`,
          height: `${Math.round(794 * scale)}px`,
          colorScheme: 'light'
        }}
      >
        <iframe
          title={title}
          srcDoc={srcDoc}
          sandbox="allow-same-origin"
          scrolling="no"
          className="border-0 block bg-white"
          style={{
            width: '1123px',
            height: '794px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            position: 'absolute',
            top: 0,
            left: 0
          }}
        />
      </div>
    </div>
  );
};
