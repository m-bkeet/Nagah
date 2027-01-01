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
  PortalCertificatePrintInput
} from '../utils/certificatePrintHelper';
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
  const displayTitle = isEn
    ? cert.certificateTitleEn || cert.certificateTitle || cert.awardTitle || 'Certificate of Excellence'
    : cert.certificateTitle || cert.awardTitle || 'شهادة تقدير وتفوق معتمدة';
  const displayCenter = cert.centerName || effectiveCenterName || 'النجاح للتدريب والاستشارات';
  const displayLogo = cert.logoUrl || effectiveCenterLogo;

  return (
    <div className="px-3.5 sm:px-4 pb-3 space-y-2.5">
      <div
        dir={isEn ? 'ltr' : 'rtl'}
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
        className="group relative w-full aspect-[1123/794] rounded-xl overflow-hidden border-2 border-amber-300/80 dark:border-amber-500/40 bg-gradient-to-br from-amber-50/90 via-white to-sky-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60 shadow-sm cursor-pointer p-2.5 sm:p-4 flex"
      >
        <div className="w-full h-full rounded-lg border-2 border-double border-amber-400/75 dark:border-amber-500/45 bg-white/90 dark:bg-slate-950/70 px-4 py-3 sm:px-6 sm:py-5 flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="w-full flex items-center justify-between gap-2 text-[10px] sm:text-xs font-extrabold text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2 min-w-0">
              {displayLogo && (
                <img
                  src={displayLogo}
                  alt={displayCenter}
                  loading="lazy"
                  className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border border-amber-300 bg-white shrink-0"
                />
              )}
              <span className="truncate">{displayCenter}</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isEn ? 'Verified' : 'معتمدة'}</span>
            </span>
          </div>

          <div className="my-auto space-y-1.5 sm:space-y-2 max-w-md">
            <p className="text-[11px] sm:text-sm font-black uppercase tracking-wide text-amber-700 dark:text-amber-300 line-clamp-1">
              {displayTitle}
            </p>
            <h4 className="text-base sm:text-2xl font-black text-slate-900 dark:text-white line-clamp-1">
              {cert.traineeName}
            </h4>
            {cert.courseName && (
              <p className="text-xs sm:text-sm font-bold text-sky-700 dark:text-sky-300 line-clamp-1">
                {cert.courseName}
              </p>
            )}
            {(cert.gradeLabel || cert.percentage !== undefined) && (
              <p className="text-[11px] sm:text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                {[cert.gradeLabel, cert.percentage !== undefined ? `${cert.percentage}%` : ''].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <div className="w-full flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-semibold border-t border-amber-200/70 dark:border-slate-800 pt-2">
            <span className="font-mono">{cert.serialNumber ? `#${cert.serialNumber}` : ''}</span>
            <span>{cert.issueDate || ''}</span>
          </div>
        </div>

        <div className="absolute bottom-3 left-3 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/85 text-white text-[11px] font-bold shadow">
            <Maximize2 className="w-3.5 h-3.5" />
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
    if (typeof window === 'undefined') return 0.5;
    const availW = Math.max(240, window.innerWidth - 36);
    const availH = Math.max(180, window.innerHeight - 130);
    return Math.max(0.2, Math.min(availW / 1123, availH / 794, 1));
  });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const recalc = () => {
      const w = el.clientWidth || (typeof window !== 'undefined' ? window.innerWidth - 32 : 360);
      const h = el.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 120 : 520);
      const s = Math.min(w / 1123, h / 794, 1);
      if (Number.isFinite(s) && s > 0.08) setScale(s);
    };
    recalc();
    const raf = typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame(recalc) : 0;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(recalc);
      ro.observe(el);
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
