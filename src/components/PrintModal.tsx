import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useCenter } from '../context/CenterContext';
import { Printer, X, Download, QrCode, Trophy, Palette, Copy, Share2, Check } from 'lucide-react';
import QRCode from 'qrcode';
import { CertificateTemplate } from '../types';
import { OfficialSealBadge } from './OfficialSealBadge';
import { AttendanceSheetReport } from './AttendanceSheetReport';
import { SessionCelebrationOverlay } from './SessionCelebrationOverlay';
import { CertificateA4Sheet } from './CertificateA4Sheet';
import { audioService } from '../services/audioService';
import confetti from 'canvas-confetti';
import { getEffectiveCenterLogo, handleLogoError, getResolvedTraineePhoto } from '../utils/centerLogo';
import { getPublicBaseUrl, sanitizePublicVerificationUrl } from '../utils/urlHelper';
import { formatArabicDateWithDay, resolveDisplayNextDueDate } from '../utils/paymentUtils';
import { captureA4CertificateToCanvas, A4_LANDSCAPE_PX } from '../utils/captureUtils';
import {
  printCertificateHtmlAsA4,
  resolveLightCertificateTheme,
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId
} from '../utils/certificatePrintHelper';
import { printExecutiveExamReport, synthesizeStudentEvaluation } from '../utils/examReportPrintHelper';
import {
  translateCourseToEnglish,
  translateTrainerToEnglish,
  transliterateArabicToEnglish,
  translateHoursToEnglish,
  translateGradeToEnglish
} from '../utils/certificateHelpers';

const QRCodeImage: React.FC<{ value: string; size?: number; className?: string }> = ({ value, size = 64, className = '' }) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  useEffect(() => {
    if (!value) return;
    QRCode.toDataURL(value, { width: size * 2, margin: 1 })
      .then(url => setDataUrl(url))
      .catch(() => {});
  }, [value, size]);

  if (!dataUrl) return <QrCode className={`w-6 h-6 text-slate-700 ${className}`} />;
  return <img src={dataUrl} alt="QR Code" style={{ width: size, height: size }} className={`object-contain ${className}`} />;
};

export const PrintModal: React.FC = () => {
  const { printData, setPrintData, settings, showToast, groups = [] } = useCenter();
  const printContainerRef = useRef<HTMLDivElement>(null);
  const certStageRef = useRef<HTMLDivElement>(null);
  const certSheetRef = useRef<HTMLDivElement>(null);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);
  const [certFitScale, setCertFitScale] = useState<number>(0.72);
  const [selectedCertTheme, setSelectedCertTheme] = useState<CertificateThemeId | ''>('');
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [isCopyingImg, setIsCopyingImg] = useState(false);
  const [copiedImgDone, setCopiedImgDone] = useState(false);
  const [copiedShareTextDone, setCopiedShareTextDone] = useState(false);
  const centerLogo = getEffectiveCenterLogo(settings?.logoUrl);

  useEffect(() => {
    setSelectedCertTheme('');
    setCopiedImgDone(false);
    setCopiedShareTextDone(false);
  }, [printData]);

  useEffect(() => {
    if (!printData || printData.type !== 'certificate') return;
    const updateScale = () => {
      const host = certStageRef.current;
      const availW = Math.max(500, host?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth - 80 : 900));
      const availH = Math.max(400, (typeof window !== 'undefined' ? window.innerHeight : 800) - 200);
      const calculated = Math.min(1, availW / A4_LANDSCAPE_PX.width, availH / A4_LANDSCAPE_PX.height);
      setCertFitScale(isNaN(calculated) || calculated <= 0.1 ? 0.65 : calculated);
    };
    const rafId = requestAnimationFrame(updateScale);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && certStageRef.current) {
      ro = new ResizeObserver(updateScale);
      ro.observe(certStageRef.current);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScale);
      if (ro) ro.disconnect();
    };
  }, [printData]);

  if (!printData) return null;

  const getCertSharePayload = () => {
    const cert = printData.data?.cert || printData.data;
    const trainee = printData.data?.trainee;
    const course = printData.data?.course;
    const isEn =
      cert?.language === 'en' ||
      printData.data?.template?.theme === 'english_corporate' ||
      printData.data?.template?.name?.includes('English');
    const traineeLabel = isEn
      ? (cert?.traineeNameEn || transliterateArabicToEnglish(cert?.traineeName || trainee?.fullName || ''))
      : (cert?.traineeName || trainee?.fullName || printData.data?.traineeName || 'المتدرب المتميز');
    const courseLabel = isEn
      ? (cert?.courseNameEn || translateCourseToEnglish(cert?.courseName || course?.name || ''))
      : (cert?.courseName || course?.name || printData.data?.courseName || 'الدورة التدريبية');
    const serial = cert?.serialNumber || cert?.certificateNumber || printData.data?.serialNumber || 'CERT';
    const traineeCode = trainee?.code || cert?.traineeCode || '';
    const verifyUrl = settings?.qrCodeVerificationUrl
      ? `${settings.qrCodeVerificationUrl}?id=${encodeURIComponent(serial)}`
      : `${getPublicBaseUrl()}/?verify=${encodeURIComponent(serial)}${traineeCode ? `&code=${encodeURIComponent(traineeCode)}` : ''}`;
    const gradeLabel = isEn ? translateGradeToEnglish(cert?.grade || 'Excellent') : (cert?.grade || 'امتياز');

    const message = isEn
      ? [
          `🎓✨ *Congratulations on Your Achievement!*`,
          `🌟 *Nagah Training & Consulting Center* proudly certifies:`,
          `👤 Trainee: *${traineeLabel}*${traineeCode ? ` (${traineeCode})` : ''}`,
          `📚 Program: *${courseLabel}*`,
          `🏆 Distinction: *${gradeLabel}*`,
          `🔖 Certificate No: \`${serial}\``,
          `🔗 Verify Certificate: ${verifyUrl}`
        ].join('\n')
      : [
          `🎓✨ *تهنئة بالتميز والتفوق من مركز النجاح للتدريب والاستشارات!*`,
          `🌟 نبارك للمتدرب/ة المتفوق/ة: *${traineeLabel}*${traineeCode ? ` (${traineeCode})` : ''}`,
          `📚 لإتمام واجتياز: *${courseLabel}*`,
          `🏆 التقدير / الاستحقاق: *${gradeLabel}*`,
          `🔖 رقم التوثيق المعتمد: ${serial}`,
          `🔗 للتحقق من الشهادة إلكترونياً: ${verifyUrl}`
        ].join('\n');

    return { traineeLabel, courseLabel, serial, verifyUrl, message };
  };

  const handleDownloadCertPng = async () => {
    if (!certSheetRef.current || printData.type !== 'certificate') return;
    setIsDownloadingPng(true);
    try {
      const canvas = await captureA4CertificateToCanvas(certSheetRef.current, 2);
      if (!canvas) throw new Error('failed');
      const cert = printData.data?.cert || printData.data;
      const traineeLabel = (cert?.traineeName || printData.data?.traineeName || 'متدرب').replace(/\s+/g, '_');
      const serialLabel = cert?.serialNumber || cert?.certificateNumber || 'A4';
      const link = document.createElement('a');
      link.download = `شهادة_${traineeLabel}_${serialLabel}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    } catch {}
    finally {
      setIsDownloadingPng(false);
    }
  };

  const handleCopyCertImage = async () => {
    if (!certSheetRef.current || printData.type !== 'certificate') return;
    setIsCopyingImg(true);
    try {
      const canvas = await captureA4CertificateToCanvas(certSheetRef.current, 2);
      if (!canvas) throw new Error('capture_failed');
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
      if (!blob) throw new Error('blob_failed');
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImgDone(true);
        setTimeout(() => setCopiedImgDone(false), 2500);
        showToast?.('تم نسخ صورة الشهادة (A4) بنجاح! يمكنك لصقها مباشرة في واتساب أو فيسبوك 📋🖼️', 'success');
      } else {
        throw new Error('clipboard_unsupported');
      }
    } catch {
      showToast?.('المتصفح لا يدعم نسخ الصور مباشرة هنا، جاري تنزيل الصورة A4 بدلاً من ذلك...', 'info');
      await handleDownloadCertPng();
    } finally {
      setIsCopyingImg(false);
    }
  };

  const handleCopyShareMessage = async () => {
    try {
      const { message } = getCertSharePayload();
      await navigator.clipboard.writeText(message);
      setCopiedShareTextDone(true);
      setTimeout(() => setCopiedShareTextDone(false), 2500);
      showToast?.('تم نسخ نص التهنئة ورابط التوثيق 📋✨', 'success');
    } catch {
      showToast?.('تعذر نسخ النص للمحفظة', 'error');
    }
  };

  const handleShareWhatsApp = () => {
    const { message } = getCertSharePayload();
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const handleShareFacebook = async () => {
    const { verifyUrl, message } = getCertSharePayload();
    try {
      await navigator.clipboard.writeText(message);
      showToast?.('تم نسخ نص التهنئة لكي تلصقه بسهولة في منشور الجروب على فيسبوك 👍', 'info');
    } catch {}
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(verifyUrl)}&quote=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  // Ultra-reliable standalone printable HTML generator & printer
  const handleDirectPrint = () => {
    if (!printContainerRef.current) {
      window.print();
      return;
    }

    const isCertificate = printData.type === 'certificate';
    if (isCertificate) {
      const c = printData.data?.cert;
      const t = printData.data?.template;
      const isEnCert = c?.language === 'en' || t?.theme === 'english_corporate' || t?.name?.includes('انجليزي') || t?.name?.includes('English');
      const targetHtml = certSheetRef.current ? certSheetRef.current.outerHTML : printContainerRef.current.innerHTML;
      printCertificateHtmlAsA4(targetHtml, printData.title || 'طباعة شهادة معتمدة', isEnCert ? 'ltr' : 'rtl');
      return;
    }
    const contentHtml = printContainerRef.current.innerHTML;
    const orientation = 'portrait';

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.top = '-9999px';
    printFrame.style.left = '-9999px';
    printFrame.style.width = '1200px';
    printFrame.style.height = '850px';
    printFrame.style.border = 'none';
    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    const parentStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(el => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8" />
        <title>${printData.title || 'طباعة مستند'}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700;900&display=swap" rel="stylesheet">
        ${parentStyles}
        <style>
          @page {
            size: A4 ${orientation};
            margin: ${isCertificate ? '0' : '8mm'};
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body {
            font-family: 'Cairo', system-ui, -apple-system, sans-serif;
            background: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            ${isCertificate ? 'width: 297mm; height: 210mm; max-height: 210mm; overflow: hidden !important;' : ''}
          }
          .print-wrapper {
            width: 100%;
            height: 100%;
            display: flex;
            justify-content: center;
            align-items: center;
            background: #ffffff !important;
            color: #0f172a !important;
            box-sizing: border-box;
            ${isCertificate ? 'padding: 4mm;' : ''}
          }
          .print-certificate-sheet {
            width: 100% !important;
            max-width: 289mm !important;
            height: 202mm !important;
            max-height: 202mm !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            box-sizing: border-box !important;
            margin: 0 auto !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            overflow: hidden !important;
          }
          /* Fallback Tailwind-like resets for printable sheet */
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .text-left { text-align: left; }
          .font-bold { font-weight: 700; }
          .font-black { font-weight: 900; }
          .border-b { border-bottom: 1px solid #cbd5e1; }
          .border-t { border-top: 1px solid #cbd5e1; }
          .flex { display: flex; }
          .inline-flex { display: inline-flex; }
          .items-center { align-items: center; }
          .justify-between { justify-content: space-between; }
          .justify-center { justify-content: center; }
          .grid { display: grid; }
          .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .w-full { width: 100%; }
          .no-print { display: none !important; }
        </style>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body>
        <div class="print-wrapper">
          ${contentHtml}
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.focus();
              window.print();
              setTimeout(function() {
                try { window.parent.document.body.removeChild(window.frameElement); } catch(e){}
              }, 1200);
            }, 300);
          };
        </script>
      </body>
      </html>
    `);
    doc.close();
  };

  const renderContent = () => {
    switch (printData.type) {
      case 'trainee_badge': {
        const { trainee, branchName, courseName } = printData.data;
        const managerName = settings?.managerName || 'د. محمد رمضان بخيت';
        const scanUrl = `${getPublicBaseUrl()}/?view=student_portal&action=checkin&source=badge_print`;

        return (
          <div className="w-[360px] mx-auto bg-white text-slate-900 border-2 border-amber-500 rounded-3xl shadow-xl font-sans print:shadow-none print:border-amber-500 relative overflow-hidden flex flex-col justify-between" dir="rtl">
            {/* Lanyard punch slot guide */}
            <div className="w-10 h-1.5 mx-auto mt-2 bg-slate-300 rounded-full print:bg-slate-400" />

            {/* Top decorative header with Logo & Gold trim */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-3.5 mt-1 border-y-2 border-amber-500 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 bg-white rounded-xl p-1 border border-amber-400 shadow flex items-center justify-center shrink-0">
                  <img src={centerLogo} alt="شعار المركز" className="w-full h-full object-contain" onError={handleLogoError} />
                </div>
                <div className="text-right">
                  <h3 className="font-black text-xs sm:text-sm text-amber-400 leading-tight">{settings?.centerName || 'النجاح للتدريب والاستشارات'}</h3>
                  <p className="text-[9px] text-slate-200 font-bold mt-0.5">🌟 بطاقة العضوية والتدريب الرسمية الذكية</p>
                </div>
              </div>
              <span className="text-[8px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/40 px-2 py-0.5 rounded-full">
                2026/2027
              </span>
            </div>

            {/* Photo & Code Banner */}
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-18 h-18 rounded-2xl border-2 border-amber-500 overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 shadow-sm">
                  {trainee.photoUrl ? (
                    <img
                      src={trainee.photoUrl}
                      alt={trainee.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 font-black text-xl flex flex-col items-center justify-center">
                      <span>{trainee.fullName?.charAt(0) || 'م'}</span>
                      <span className="text-[7px] font-bold mt-0.5 text-slate-900">الصورة قيد المزامنة</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center">
                  <span className="text-[9px] font-bold text-slate-500 block">كود المتدرب المعتمد</span>
                  <span className="text-xl font-black text-amber-600 font-mono tracking-widest block">{trainee.code}</span>
                  <span className="text-[8px] font-bold text-emerald-600 block mt-0.5">● عضوية مسجلة ومفعلة</span>
                </div>
              </div>

              {/* Trainee Details Table */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-right text-xs">
                <div className="flex justify-between items-center border-b border-slate-200 pb-1">
                  <span className="text-slate-500 text-[10px] font-bold">اسم المتدرب:</span>
                  <span className="font-black text-slate-900 text-xs">{trainee.fullName}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-1">
                  <span className="text-slate-500 text-[10px] font-bold">الصف / الدورة:</span>
                  <span className="font-bold text-amber-700 text-xs">{courseName || 'الدورة التدريبية'}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-1">
                  <span className="text-slate-500 text-[10px] font-bold">الفرع:</span>
                  <span className="font-semibold text-slate-800 text-xs">{branchName || 'فرع النجاح'}</span>
                </div>
                {trainee.phone && (
                  <div className="flex justify-between items-center border-b border-slate-200 pb-1">
                    <span className="text-slate-500 text-[10px] font-bold">هاتف التواصل:</span>
                    <span className="font-mono text-xs text-slate-900" dir="ltr">{trainee.phone}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 text-[10px] font-bold">تاريخ الالتحاق والتسجيل باليوم:</span>
                  <span className="text-[10px] font-black text-sky-800">
                    {formatArabicDateWithDay(
                      trainee.registrationDate ||
                      trainee.enrollmentDate ||
                      trainee.subscriptionStartDate ||
                      (trainee.createdAt ? trainee.createdAt.split('T')[0] : '') ||
                      '2026-09-01'
                    )}
                  </span>
                </div>
              </div>

              {/* QR Code & Director Signature */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                <div className="flex flex-col items-center shrink-0 bg-white p-1 rounded-lg border border-amber-400">
                  <QRCodeImage value={scanUrl} size={56} />
                  <span className="text-[6.5px] font-bold text-slate-900 mt-0.5">مسح للحضور والملف</span>
                </div>

                <div className="flex-1 text-center">
                  <span className="text-[8px] font-bold text-slate-500 block">مدير عام المركز</span>
                  <span className="text-[11px] font-black text-amber-600 block mt-0.5">{managerName}</span>
                  <svg className="w-20 h-5 mx-auto mt-0.5" viewBox="0 0 140 40" fill="none">
                    <path d="M10 25 C30 5, 45 35, 70 15 C95 -5, 110 30, 130 18" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M40 32 C60 28, 85 32, 115 28" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <span className="text-[7px] font-bold text-emerald-600 block">✓ معتمد رسمياً</span>
                </div>
              </div>
            </div>

            {/* Bottom Footer Strip */}
            <div className="bg-slate-900 text-slate-300 px-4 py-2 text-[8px] font-bold flex justify-between items-center border-t border-amber-500">
              <span>النجاح للتدريب والاستشارات © 2026/2027</span>
              <span className="text-amber-400">معتمد ★ SMART ID</span>
            </div>
          </div>
        );
      }

      case 'receipt': {
        const { payment, trainee, branchName, courseName } = printData.data;
        const resolvedDue = resolveDisplayNextDueDate(payment);
        return (
          <div className="max-w-2xl mx-auto bg-white text-slate-900 border-2 border-slate-800 rounded-2xl p-6 shadow-md print:shadow-none print:border-none">
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl border border-amber-500 p-1">
                  <img src={centerLogo} alt="مركز النجاح" className="w-full h-full object-contain" onError={handleLogoError} />
                </div>
                <div>
                  <h2 className="font-black text-lg text-slate-900">{settings?.centerName || 'مركز النجاح للتدريب والاستشارات'}</h2>
                  <p className="text-xs text-slate-600 font-medium">سند قبض مالي رسمي - Official Receipt</p>
                </div>
              </div>
              <div className="text-left font-mono">
                <div className="text-sm font-black text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                  {payment.receiptNumber}
                </div>
                <div className="text-xs text-slate-500 mt-1">التاريخ: {payment.date}</div>
              </div>
            </div>

            {/* Body */}
            <div className="grid grid-cols-2 gap-4 text-xs mb-6">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-slate-500 block mb-1">بيانات المتدرب:</span>
                <p className="font-bold text-sm text-slate-900">{trainee?.fullName || 'متدرب'}</p>
                <p className="text-slate-600 mt-0.5">كود: <span className="font-mono font-bold">{trainee?.code}</span></p>
                <p className="text-slate-600">الهاتف: {trainee?.phone}</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-slate-500 block mb-1">بيانات الدورة والفرع:</span>
                <p className="font-bold text-sm text-slate-900">{courseName || 'دورة تدريبية'}</p>
                <p className="text-slate-600 mt-0.5">الفرع: {branchName || 'الرئيسي'}</p>
                <p className="text-slate-600">طريقة الدفع: {payment.paymentMethod}</p>
                {payment.targetMonth && (
                  <p className="text-slate-700 font-bold mt-0.5">عن شهر / الفترة: {payment.targetMonth}</p>
                )}
                {resolvedDue && (
                  <p className="text-emerald-700 font-bold mt-0.5">مسدد حتى: {resolvedDue}</p>
                )}
              </div>
            </div>

            {/* Amount Box */}
            <div className="bg-amber-50 border-2 border-amber-500/40 rounded-xl p-4 text-center mb-6">
              <span className="text-xs font-bold text-slate-600 block">المبلغ المدفوع</span>
              <span className="text-3xl font-black text-amber-600 font-mono tracking-tight">
                {payment.amount} <span className="text-base font-bold text-slate-700">جنيه مصري</span>
              </span>
            </div>

            {/* Balance Summary */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs border border-slate-200 rounded-xl p-2.5 bg-slate-50 mb-6">
              <div>
                <span className="text-slate-500 block">إجمالي الرسوم</span>
                <span className="font-bold font-mono">{trainee?.netAmount || 0} ج.م</span>
              </div>
              <div className="border-x border-slate-200">
                <span className="text-slate-500 block">إجمالي المدفوع</span>
                <span className="font-bold font-mono text-emerald-600">{trainee?.paidAmount || 0} ج.م</span>
              </div>
              <div>
                <span className="text-slate-500 block">المتبقي</span>
                <span className="font-bold font-mono text-rose-600">{trainee?.remainingAmount || 0} ج.م</span>
              </div>
            </div>

            {/* Signatures */}
            <div className="flex justify-between items-end pt-4 border-t border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block mb-8">المستلم (الخزينة): {payment.receivedByUserName || 'مسؤول الخزينة'}</span>
                <div className="w-32 border-b border-slate-400"></div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="text-center relative flex justify-center items-center">
                  {settings?.sealImageUrl ? (
                    <img src={settings.sealImageUrl} alt="ختم المركز المعتمد" className="w-24 h-24 object-contain opacity-90" style={{ mixBlendMode: (settings?.sealBlendMode as any) || 'multiply' }} />
                  ) : (
                    <img src="/stamp.svg" alt="ختم المركز المعتمد" className="w-24 h-24 object-contain opacity-90" />
                  )}
                </div>
                <div className="text-center border border-slate-200 rounded-xl p-1.5 bg-white">
                  <QRCodeImage
                    value={`${(settings?.qrCodeVerificationUrl || getPublicBaseUrl()).replace(/\/+$/, '')}/?verifyReceipt=${encodeURIComponent(payment.receiptNumber || payment.id || '')}`}
                    size={54}
                  />
                  <span className="block text-[9px] text-slate-500 font-bold mt-0.5">تحقق رقمي</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 block mb-8">توقيع المستلم / ولي الأمر:</span>
                <div className="w-32 border-b border-slate-400"></div>
              </div>
            </div>
          </div>
        );
      }

            case 'certificate': {
        const { cert, trainee, course, template } = printData.data;
        const tmpl: CertificateTemplate = template || {
          id: 'default',
          name: 'الملكي الذهبي',
          theme: 'classic_gold',
          primaryColor: '#d97706',
          accentColor: '#b45309',
          titleArabic: 'شهادة إتمام برنامج تدريبي وتفوق',
          titleEnglish: 'CERTIFICATE OF ACHIEVEMENT & EXCELLENCE',
          subTitleArabic: 'يشهد مركز النجاح للتدريب والاستشارات بأن المتدرب / المتدربة:',
          bodyTemplate: 'قد أتم بنجاح متطلبات الدورة واجتاز التقييمات العملية المقررة',
          sealText: 'ختم المركز المعتمد',
          managerTitle: 'مدير عام المركز',
          managerName: 'د. محمد رمضان بخيت',
          trainerTitle: 'المدرب المعتمد',
          showQrCode: true,
          borderStyle: 'double'
        };

        
        const isEnglish = cert?.language === 'en' || tmpl.theme === ('english_corporate' as any) || tmpl.name?.includes('انجليزي') || tmpl.name?.includes('English');
        const savedTheme = cert?.templateTheme || '';

        const issueDate = cert?.issueDate || new Date().toISOString().split('T')[0];
        const grade = isEnglish
          ? translateGradeToEnglish(cert?.grade || 'Excellent')
          : (cert?.grade || 'ممتاز');
        const trainerName = isEnglish
          ? (cert?.trainerNameEn || translateTrainerToEnglish(cert?.trainerName || 'المدرب المعتمد'))
          : (cert?.trainerName || 'المدرب المعتمد');
        const branchName = printData.data?.branchName || 'مركز النجاح للتدريب';
        const isDifferentCourse = Boolean(
          cert?.isDifferentCourse ||
            cert?.isCustomCourse ||
            cert?.courseId === 'custom-course' ||
            (trainee?.courseId && cert?.courseId && cert.courseId !== trainee.courseId)
        );
        const isCompletionCert =
          cert?.type === 'achievement' ||
          cert?.type === 'completion' ||
          String(cert?.certificateTitle || '').includes('إتمام') ||
          String(cert?.awardTitle || '').includes('إتمام');

        const studentActualGroup = groups.find((g: any) => g.id === trainee?.groupId);
        const rawGroupName = (isDifferentCourse || isCompletionCert)
          ? ''
          : (studentActualGroup?.name ||
              (printData.data?.groupName && printData.data.groupName !== 'المجموعة التدريبية'
                ? printData.data.groupName
                : (cert?.groupName || '')));
        const groupName = rawGroupName;
        const courseHours = course?.durationHours ? String(course.durationHours) : '30';

        const traineeName = isEnglish
          ? (cert?.traineeNameEn || transliterateArabicToEnglish(cert?.traineeName || trainee?.fullName || ''))
          : (cert?.traineeName || trainee?.fullName || 'اسم المتدرب');

        const courseName = isEnglish
          ? (cert?.courseNameEn || translateCourseToEnglish(cert?.courseName || course?.name || ''))
          : (cert?.courseName || course?.name || 'اسم الدورة التدريبية');

        const durationText = isEnglish
          ? (translateHoursToEnglish(cert?.durationText || `${course?.durationHours || 30} ساعة`))
          : (cert?.durationText || `${course?.durationHours || 30} ساعة`);
        const periodText = cert?.periodText || (course?.startDate && course?.endDate ? `${course.startDate} - ${course.endDate}` : 'معتمدة');
        const courseCode = course?.code || (courseName ? courseName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() : 'ICT4');
        const traineeCode = trainee?.code || 'C001';
        const serialNo = cert?.serialNumber || cert?.certificateNumber || `${courseCode}-${traineeCode}-C`;

        if (tmpl.isCustomVisual && tmpl.bgImageUrl && !selectedCertTheme && !savedTheme) {
          return (
            <div
              dir="rtl"
              className="print-certificate-sheet visual-a4-sheet w-full max-w-[960px] aspect-[297/210] mx-auto relative bg-white overflow-hidden flex flex-col shadow-xl"
            >
              {/* Background Image */}
              <div 
                className="absolute inset-0 z-0" 
                style={{
                  backgroundImage: `url(${tmpl.bgImageUrl})`,
                  backgroundSize: '100% 100%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat'
                }}
              />
              
              {/* Overlay Fields */}
              <div className="absolute inset-0 z-10 pointer-events-none">
                {tmpl.visualFields?.filter(f => f.visible).map(field => {
                  let value = '';
                  if (field.id.startsWith('customField')) {
                    value = field.label; // Use label as the text content for custom fields
                  } else {
                    switch(field.id) {
                      case 'traineeName': value = traineeName; break;
                      case 'courseName': value = courseName; break;
                      case 'issueDate': value = issueDate; break;
                      case 'grade': value = grade; break;
                      case 'serialNo': value = serialNo; break;
                      case 'trainerName': value = trainerName; break;
                      case 'branchName': value = branchName; break;
                      case 'groupName': value = groupName; break;
                      case 'courseHours': value = courseHours; break;
                      case 'qrCode': value = 'QR'; break;
                      default: value = field.label; break;
                    }
                  }
                  
                  if (field.id === 'qrCode') {
                    return (
                      <div
                        key={field.id}
                        className="absolute pointer-events-auto"
                          style={{
                            left: `${field.x}%`,
                            top: `${field.y}%`,
                            transform: 'translate(-50%, -50%)',
                            width: `${field.width || field.fontSize}px`,
                            height: `${field.width || field.fontSize}px`
                          }}
                        >
                          <QRCodeImage 
                            value={settings?.qrCodeVerificationUrl ? `${sanitizePublicVerificationUrl(settings.qrCodeVerificationUrl)}?id=${encodeURIComponent(serialNo)}` : `${getPublicBaseUrl()}/?verify=${encodeURIComponent(serialNo)}`} 
                            size={field.width || field.fontSize || 64} 
                          />
                        </div>
                      );
                  }
                  
                  return (
                    <div
                      key={field.id}
                      className="absolute pointer-events-auto"
                      style={{
                        left: `${field.x}%`,
                        top: `${field.y}%`,
                        transform: 'translate(-50%, -50%)',
                        color: field.color,
                        fontSize: `${field.fontSize}px`,
                        fontFamily: field.fontFamily,
                        textAlign: field.textAlign,
                        width: field.width ? `${field.width}px` : 'auto',
                        lineHeight: 1.2
                      }}
                    >
                      {value}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        const mappedThemeId = selectedCertTheme
          ? selectedCertTheme
          : savedTheme
          ? savedTheme
          : tmpl.theme === 'rose_blossom'
          ? 'rose_blossom'
          : tmpl.theme === 'royal_emerald'
          ? 'emerald_prestige'
          : tmpl.theme === 'diamond_blue'
          ? 'sapphire_luxury'
          : tmpl.theme === 'imperial_ruby'
          ? 'imperial_ruby'
          : tmpl.theme === 'andalusian_teal'
          ? 'andalusian_teal'
          : 'royal_gold';
        const th = resolveLightCertificateTheme(mappedThemeId);

        const isAppreciation =
          cert?.type === 'appreciation' ||
          cert?.type === 'excellence' ||
          String(cert?.certificateTitle || '').includes('تقدير') ||
          String(cert?.certificateTitle || '').includes('تميز') ||
          String(cert?.certificateTitle || '').includes('وسام');

        const resolvedVerifyUrl = settings?.qrCodeVerificationUrl
          ? `${settings.qrCodeVerificationUrl}?id=${encodeURIComponent(serialNo)}`
          : `${getPublicBaseUrl()}/?verify=${encodeURIComponent(serialNo)}${traineeCode ? `&code=${encodeURIComponent(traineeCode)}` : ''}`;

        const rawPraise = cert?.customPraise || cert?.certificateText || '';
        const hasArabicPraise = /[\u0600-\u06FF]/.test(rawPraise);
        const resolvedPraise = isEnglish
          ? (cert?.customPraiseEn ||
              (rawPraise && !hasArabicPraise ? rawPraise : '') ||
              (isAppreciation
                ? 'In recognition of outstanding performance, exceptional dedication, and successful evaluations.'
                : 'In recognition of successfully completing the program requirements with distinction.'))
          : (rawPraise ||
              (isAppreciation
                ? 'وذلك تقديراً لأدائه المتميز وتفوقه الاستثنائي واجتيازه التقييمات المقررة، متمنين له دوام التوفيق والنجاح.'
                : 'وقد شارك بتميز وفاعلية مع التمنيات بدوام التوفيق والنجاح المستمر.'));

        const rawAward = cert?.awardTitle || '';
        const resolvedAwardTitle = isEnglish
          ? (cert?.awardTitleEn || (rawAward && !/[\u0600-\u06FF]/.test(rawAward) ? rawAward : '') || grade || courseName)
          : (rawAward || (cert?.grade && !String(cert.grade).includes('وسام') ? String(cert.grade) : courseName));

        const rawLecture = cert?.lectureTitle || '';
        const resolvedDetailsText = isEnglish
          ? (cert?.lectureTitleEn || (rawLecture && !/[\u0600-\u06FF]/.test(rawLecture) ? rawLecture : '') || durationText || grade)
          : (rawLecture || durationText || grade);

        const rawManager = cert?.managerName || tmpl.managerName || settings?.managerName || 'د. محمد رمضان بخيت';
        const resolvedManagerName = isEnglish
          ? (cert?.managerNameEn || (!/[\u0600-\u06FF]/.test(rawManager) ? rawManager : 'Dr. M. Ramadan Bkeet'))
          : rawManager;

        const scaledW = Math.round(A4_LANDSCAPE_PX.width * certFitScale);
        const scaledH = Math.round(A4_LANDSCAPE_PX.height * certFitScale);

        return (
          <div ref={certStageRef} className="w-full flex flex-col items-center justify-center py-1">
            <div
              className="relative shrink-0 shadow-2xl border border-slate-300/80 bg-white overflow-hidden"
              style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
            >
              <CertificateA4Sheet
                sheetRef={certSheetRef}
                scale={certFitScale}
                themeId={th.id}
                isEnglish={isEnglish}
                certificateType={cert?.type || (isAppreciation ? 'appreciation' : 'achievement')}
                certificateTitle={isEnglish ? undefined : (cert?.certificateTitle || tmpl.titleArabic)}
                certificateTitleEn={isEnglish ? (cert?.certificateTitleEn || tmpl.titleEnglish) : undefined}
                traineeName={traineeName}
                traineeCode={trainee?.code || cert?.traineeCode || ''}
                traineePhoto={getResolvedTraineePhoto(trainee) || cert?.traineePhoto || ''}
                showTraineePhoto={Boolean(getResolvedTraineePhoto(trainee) || cert?.traineePhoto)}
                groupName={groupName}
                courseName={courseName}
                detailsText={resolvedDetailsText}
                awardTitle={resolvedAwardTitle}
                praiseText={resolvedPraise}
                trainerName={trainerName}
                managerName={resolvedManagerName}
                serialNumber={serialNo}
                issueDate={issueDate}
                pointsEarned={cert?.pointsEarned}
                starsCount={cert?.starsCount || 5}
                verifyUrl={resolvedVerifyUrl}
                centerLogo={centerLogo}
                centerName={settings?.centerName || 'مركز النجاح للتدريب والاستشارات'}
                trainerSignatureUrl={settings?.trainerSignatureUrl}
                managerSignatureUrl={settings?.signatureImageUrl}
                sealImageUrl={settings?.sealImageUrl}
              />
            </div>
          </div>
        );
      }

      case 'exam_results': {
        const payload = printData.data || {};
        const rows: any[] = Array.isArray(payload.rows) ? payload.rows : [];
        const stats = payload.stats || {};
        const totalMarks = Number(payload.totalMarks) || 100;
        const passingMarks = Number(payload.passingMarks) || Math.ceil(totalMarks * 0.5);
        const passedCount = stats.passed ?? rows.filter((r: any) => r.score !== null && r.score !== undefined && r.attendanceStatus !== 'absent' && Number(r.score) >= passingMarks).length;
        const highestScore = stats.highest ?? (rows.length > 0 ? Math.max(...rows.map((r: any) => Number(r.score) || 0)) : 0);

        return (
          <div className="bg-white text-slate-900 p-6 sm:p-8 rounded-2xl shadow-lg max-w-4xl mx-auto space-y-5 font-sans border border-slate-200" dir="rtl">
            {/* Institutional Masthead */}
            <div className="flex items-center justify-between border-b-[3px] border-slate-900 pb-4 gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={centerLogo}
                  alt={settings?.centerName || settings?.name || 'شعار السنتر'}
                  onError={handleLogoError}
                  className="w-16 h-16 rounded-2xl object-contain border border-slate-200 bg-white p-1.5 shrink-0"
                />
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight">
                    {settings?.centerName || settings?.name || 'مركز النجاح للتدريب والاستشارات'}
                  </h2>
                  <p className="text-xs font-bold text-slate-600 mt-0.5">
                    التقرير التنفيذي المعتمد لنتائج الاختبار التقييمي وتوصيات الأداء
                  </p>
                </div>
              </div>
              <div className="text-left space-y-1.5">
                <span className="inline-block px-3.5 py-1.5 rounded-xl bg-slate-900 text-amber-300 text-xs font-black">
                  {payload.examTitle || printData.title}
                </span>
                <p className="text-[11px] font-bold text-slate-600 tabular-nums">
                  تاريخ التقرير: {payload.examDate || new Date().toISOString().split('T')[0]}
                </p>
              </div>
            </div>

            {/* Metadata Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">البرنامج / المادة</span>
                <strong className="text-slate-950 font-black">{payload.courseName || '—'}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">المجموعة التدريبية</span>
                <strong className="text-slate-950 font-black">{payload.groupName || '—'}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">المحاضر المشرف</span>
                <strong className="text-slate-950 font-black">{payload.trainerName || 'المحاضر المشرف'}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">الدرجة العظمى / النجاح</span>
                <strong className="text-slate-950 font-black tabular-nums">{totalMarks} / {passingMarks}</strong>
              </div>
            </div>

            {/* Executive KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-[10px] font-bold text-slate-500">تم رصدهم / الإجمالي</div>
                <div className="text-base font-black text-slate-900 tabular-nums mt-0.5">{stats.graded ?? rows.filter((r: any) => r.score !== null).length} / {stats.total ?? rows.length}</div>
              </div>
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70">
                <div className="text-[10px] font-bold text-emerald-700">الناجحون</div>
                <div className="text-base font-black text-emerald-900 tabular-nums mt-0.5">{passedCount} طالب</div>
              </div>
              <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/70">
                <div className="text-[10px] font-bold text-indigo-700">نسبة النجاح</div>
                <div className="text-base font-black text-indigo-900 tabular-nums mt-0.5">{stats.passRate ?? 0}%</div>
              </div>
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/70">
                <div className="text-[10px] font-bold text-blue-700">المتوسط العام</div>
                <div className="text-base font-black text-blue-900 tabular-nums mt-0.5">{stats.avg ?? 0} / {totalMarks}</div>
              </div>
              <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold text-amber-800">أعلى درجة</div>
                <div className="text-base font-black text-amber-900 tabular-nums mt-0.5">{highestScore} / {totalMarks}</div>
              </div>
            </div>

            {/* Executive Results Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-300">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-amber-100 font-black">
                    <th className="p-2.5 border-b border-slate-700 w-10 text-center">م</th>
                    <th className="p-2.5 border-b border-slate-700 w-16 text-center">الترتيب</th>
                    <th className="p-2.5 border-b border-slate-700 w-24">الكود</th>
                    <th className="p-2.5 border-b border-slate-700">اسم المتدرب</th>
                    <th className="p-2.5 border-b border-slate-700 w-24 text-center">الدرجة</th>
                    <th className="p-2.5 border-b border-slate-700 w-16 text-center">النسبة</th>
                    <th className="p-2.5 border-b border-slate-700 w-24 text-center">التقدير</th>
                    <th className="p-2.5 border-b border-slate-700">التقييم والتوصية التربوية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-500 font-bold">
                        لا توجد بيانات درجات للعرض في هذا الاختبار حتى الآن
                      </td>
                    </tr>
                  ) : (
                    rows.map((r: any, i: number) => {
                      const autoEval = r.trainerEvaluation || (r.score !== null && r.score !== undefined
                        ? synthesizeStudentEvaluation({
                            score: Number(r.score) || 0,
                            totalMarks,
                            passingMarks,
                            bonusMarks: r.bonusMarks,
                            answerReview: r.answerReview
                          })
                        : (r.notes || '—'));
                      const rankDisplay = r.rank === 1 ? '🥇 #1' : r.rank === 2 ? '🥈 #2' : r.rank === 3 ? '🥉 #3' : r.rank ? `#${r.rank}` : '—';
                      return (
                        <tr key={r.traineeCode || i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                          <td className="p-2.5 text-center font-bold text-slate-600 tabular-nums">{r.index ?? i + 1}</td>
                          <td className="p-2.5 text-center font-black text-amber-700 tabular-nums">{rankDisplay}</td>
                          <td className="p-2.5 font-mono font-bold text-slate-700">{r.traineeCode || '—'}</td>
                          <td className="p-2.5 font-black text-slate-900">
                            {r.traineeName}
                            {Number(r.bonusMarks || 0) > 0 && (
                              <span className="mr-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black tabular-nums">
                                +{r.bonusMarks} بونص
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-center font-black text-slate-950 tabular-nums">
                            {r.attendanceStatus === 'absent'
                              ? 'غائب'
                              : r.score !== null && r.score !== undefined
                              ? `${r.score} / ${totalMarks}`
                              : 'لم يُرصد'}
                          </td>
                          <td className="p-2.5 text-center font-bold text-slate-700 tabular-nums">
                            {r.percentage !== null && r.percentage !== undefined ? `${r.percentage}%` : '—'}
                          </td>
                          <td className="p-2.5 text-center font-black">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] ${
                                r.rating === 'ممتاز' || r.rating === 'جيد جداً'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : r.rating === 'جيد' || r.rating === 'مقبول'
                                  ? 'bg-blue-100 text-blue-800'
                                  : r.rating === 'راسب' || r.rating === 'غائب'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {r.rating || '—'}
                            </span>
                          </td>
                          <td className="p-2.5 text-[11px] text-slate-700 leading-snug">{autoEval}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Signatures */}
            <div className="grid grid-cols-3 items-end pt-6 border-t border-slate-300 text-center text-xs">
              <div className="space-y-2">
                <p className="font-bold text-slate-600">توقيع المحاضر المشرف</p>
                <p className="font-black text-slate-900">{payload.trainerName || 'المحاضر المشرف'}</p>
                <div className="w-36 border-b border-dashed border-slate-400 mx-auto pt-3" />
              </div>
              <div className="flex flex-col items-center justify-center">
                <OfficialSealBadge
                  centerName={settings?.centerName || settings?.name || 'مركز النجاح'}
                  size={74}
                />
              </div>
              <div className="space-y-2">
                <p className="font-bold text-slate-600">اعتماد إدارة المركز</p>
                <p className="font-black text-slate-900">{settings?.managerName || 'د. محمد رمضان بخيت'}</p>
                <div className="w-36 border-b border-dashed border-slate-400 mx-auto pt-3" />
              </div>
            </div>
          </div>
        );
      }

      case 'attendance': {
        return (
          <AttendanceSheetReport
            data={printData.data}
            onPrint={handleDirectPrint}
            onClose={() => setPrintData(null)}
          />
        );
      }

      default: {
        return (
          <div className="p-4 text-center text-slate-800 bg-white rounded-2xl">
            <h3 className="font-bold text-base mb-2">{printData.title}</h3>
            <pre className="text-xs bg-slate-100 p-3 rounded text-left overflow-auto">
              {JSON.stringify(printData.data, null, 2)}
            </pre>
          </div>
        );
      }
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm overflow-y-auto print-modal-overlay">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-5xl w-full my-auto max-h-[88vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 modal-dialog-box animate-in fade-in zoom-in-95">
        {/* Modal Topbar (hidden during print) */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 no-print bg-slate-50 dark:bg-slate-900 modal-topbar">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Printer className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{printData.title}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {printData.type === 'certificate' && !printData.data?.template?.isCustomVisual && (
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
                <Palette className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <select
                  value={selectedCertTheme || printData.data?.cert?.templateTheme || 'royal_gold'}
                  onChange={(e) => setSelectedCertTheme(e.target.value as CertificateThemeId)}
                  className="text-xs font-bold bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                  title="تغيير تصميم وقالب الشهادة"
                >
                  {(Object.keys(CERTIFICATE_LIGHT_THEMES) as CertificateThemeId[]).map((tid) => (
                    <option key={tid} value={tid} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {CERTIFICATE_LIGHT_THEMES[tid].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {printData.type === 'certificate' && certSheetRef && (
              <>
                <button
                  type="button"
                  onClick={handleCopyCertImage}
                  disabled={isCopyingImg}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                  title="نسخ صورة الشهادة للحافظة مباشرة للصقها في أي محادثة أو منشور"
                >
                  {copiedImgDone ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{isCopyingImg ? 'جاري النسخ...' : copiedImgDone ? 'تم نسخ الصورة!' : 'نسخ الصورة'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareMessage}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                  title="نسخ نص التهنئة والبيانات ورابط التحقق"
                >
                  {copiedShareTextDone ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedShareTextDone ? 'تم نسخ النص!' : 'نسخ رسالة المشاركة'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                  title="مشاركة التهنئة ورابط الشهادة على واتساب"
                >
                  <Share2 className="w-4 h-4" />
                  <span>واتساب</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareFacebook}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                  title="مشاركة على فيسبوك أو الجروب مع نسخ نص التهنئة"
                >
                  <Share2 className="w-4 h-4" />
                  <span>فيسبوك</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCertPng}
                  disabled={isDownloadingPng}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>{isDownloadingPng ? 'جاري التجهيز...' : 'صورة A4 (PNG)'}</span>
                </button>
              </>
            )}
            {printData.type === 'attendance' && (
              <button
                type="button"
                onClick={() => {
                  setIsCelebrationOpen(true);
                  audioService.playClapping(3.5);
                  const trainees = printData.data?.trainees || [];
                  const top = [...trainees].sort((a: any, b: any) => (b.points || b.totalPoints || 0) - (a.points || a.totalPoints || 0))[0];
                  const topName = top?.fullName || top?.name;
                  if (topName) {
                    audioService.playWinnerAnnouncement(topName, `topbar_${Date.now()}`);
                  } else {
                    audioService.playSessionEndFanfare();
                  }
                  try {
                    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
                  } catch {}
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-black text-xs shadow-lg shadow-purple-500/25 transition-all active:scale-95 cursor-pointer animate-pulse"
                title="إنهاء الحصة وإطلاق احتفال ختام المحاضرة وتتويج النجوم والأبطال بالصوت والكونفيتي"
              >
                <Trophy className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span>🎉 إنهاء الحصة واحتفال النجوم</span>
              </button>
            )}
            {printData.type === 'exam_results' && (
              <button
                type="button"
                onClick={() => {
                  const p = printData.data || {};
                  const rws: any[] = Array.isArray(p.rows) ? p.rows : [];
                  const tm = Number(p.totalMarks) || 100;
                  const pm = Number(p.passingMarks) || Math.ceil(tm * 0.5);
                  const passedN = p.stats?.passed ?? rws.filter(r => r.score !== null && r.score !== undefined && r.attendanceStatus !== 'absent' && Number(r.score) >= pm).length;
                  const maxS = p.stats?.highest ?? (rws.length > 0 ? Math.max(...rws.map(r => Number(r.score) || 0)) : 0);
                  printExecutiveExamReport({
                    examTitle: p.examTitle || printData.title,
                    examDate: p.examDate || new Date().toISOString().split('T')[0],
                    totalMarks: tm,
                    passingMarks: pm,
                    courseName: p.courseName || 'الدورة التدريبية',
                    groupName: p.groupName || 'المجموعة',
                    trainerName: p.trainerName || 'المحاضر المشرف',
                    centerName: settings?.centerName || settings?.name || 'مركز النجاح للتدريب والاستشارات',
                    logoUrl: centerLogo,
                    signatureImageUrl: settings?.signatureImageUrl,
                    trainerSignatureUrl: settings?.trainerSignatureUrl,
                    sealImageUrl: settings?.sealImageUrl,
                    stats: {
                      total: p.stats?.total ?? rws.length,
                      graded: p.stats?.graded ?? rws.filter(r => r.score !== null).length,
                      passed: passedN,
                      avg: p.stats?.avg ?? 0,
                      highest: maxS,
                      passRate: p.stats?.passRate ?? 0
                    },
                    rows: rws.map(r => ({ ...r, totalMarks: tm }))
                  });
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                title="تصدير وطباعة التقرير التنفيذي المنظم A4 PDF"
              >
                <Download className="w-4 h-4" />
                <span>تصدير تقرير رسمي A4 (PDF)</span>
              </button>
            )}
            <button
              onClick={handleDirectPrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:brightness-110 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة فورية / PDF</span>
            </button>
            <button
              onClick={() => setPrintData(null)}
              className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable View Container */}
        <div ref={printContainerRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-5 bg-slate-100 dark:bg-slate-950/60 print:p-0 print:bg-white print-container">
          {renderContent()}
        </div>
      </div>

      {/* Celebration Ceremony Overlay */}
      {isCelebrationOpen && printData.type === 'attendance' && (
        <SessionCelebrationOverlay
          isOpen={isCelebrationOpen}
          onClose={() => setIsCelebrationOpen(false)}
          sessionTitle={`ختام محاضرة ${printData.data?.courseName || 'المحاضرة'}`}
          groupName={printData.data?.groupName || 'المجموعة التدريبية'}
          courseName={printData.data?.courseName || 'الدورة التدريبية'}
          starWinnerName={
            (() => {
              const trainees = printData.data?.trainees || [];
              const top = [...trainees].sort((a: any, b: any) => (b.points || b.totalPoints || 0) - (a.points || a.totalPoints || 0))[0];
              return top?.fullName || top?.name || 'بطل المحاضرة';
            })()
          }
          starWinnerPoints={
            (() => {
              const trainees = printData.data?.trainees || [];
              const top = [...trainees].sort((a: any, b: any) => (b.points || b.totalPoints || 0) - (a.points || a.totalPoints || 0))[0];
              return top?.points || top?.totalPoints || 0;
            })()
          }
        />
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default PrintModal;
