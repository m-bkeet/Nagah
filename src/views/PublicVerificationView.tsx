import React, { useState, useEffect, useRef } from 'react';
import { api, request } from '../services/api';
import {
  CheckCircle2,
  ShieldCheck,
  Printer,
  Download,
  Share2,
  Copy,
  Check,
  Award,
  Calendar,
  FileText,
  Hash,
  Palette,
  Languages,
  RotateCcw,
  LayoutTemplate,
  X
} from 'lucide-react';
import { numberToArabicWords } from '../utils/numberToArabicWords';
import { resolveDisplayNextDueDate } from '../utils/paymentUtils';
import { OfficialSealBadge } from '../components/OfficialSealBadge';
import { CertificateA4Sheet } from '../components/CertificateA4Sheet';
import { LocalQrCode } from '../components/LocalQrCode';
import { captureA4CertificateToCanvas, A4_LANDSCAPE_PX } from '../utils/captureUtils';
import {
  printCertificateHtmlAsA4,
  buildA4CertificateStandaloneHtml,
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId,
  mapTemplateThemeToLightThemeId
} from '../utils/certificatePrintHelper';
import {
  transliterateArabicToEnglish,
  translateCourseToEnglish,
  translateTrainerToEnglish,
  translateHoursToEnglish,
  translateGradeToEnglish
} from '../utils/certificateHelpers';

interface PublicVerificationViewProps {
  onBack: () => void;
}

const QUICK_COLOR_PRESETS: { labelAr: string; labelEn: string; hex: string }[] = [
  { labelAr: 'ذهبي ملكي', labelEn: 'Royal Gold', hex: '#d97706' },
  { labelAr: 'أزرق ياقوتي', labelEn: 'Sapphire', hex: '#1d4ed8' },
  { labelAr: 'أخضر زمردي', labelEn: 'Emerald', hex: '#059669' },
  { labelAr: 'عنابي قرمزي', labelEn: 'Crimson', hex: '#be123c' },
  { labelAr: 'وردي لؤلؤي', labelEn: 'Rose Pearl', hex: '#ec4899' },
  { labelAr: 'فيروزي', labelEn: 'Teal', hex: '#0d9488' },
  { labelAr: 'بنفسجي', labelEn: 'Violet', hex: '#7c3aed' },
  { labelAr: 'كحلي رسمي', labelEn: 'Midnight Navy', hex: '#0f172a' }
];

const THEME_LABELS_EN: Record<CertificateThemeId, string> = {
  royal_gold: 'Royal Gold',
  sapphire_luxury: 'Sapphire Sky',
  emerald_prestige: 'Emerald Pillar',
  imperial_ruby: 'Crimson Seal',
  andalusian_teal: 'Andalusian Teal',
  royal_amethyst: 'Starlight Violet',
  rose_blossom: 'Rose Pearl',
  platinum_pearl: 'Modern Tech',
  midnight_vip: 'VIP Navy'
};

const hasArabicText = (val?: string): boolean => Boolean(val && /[\u0600-\u06FF]/.test(val));

export const PublicVerificationView: React.FC<PublicVerificationViewProps> = ({ onBack }) => {
  const [loading, setLoading] = useState(true);
  const [recordType, setRecordType] = useState<'receipt' | 'certificate' | 'attestation' | 'not_found'>('not_found');
  const [recordData, setRecordData] = useState<any>(null);
  const [centerBranding, setCenterBranding] = useState<any>(null);
  const [availableTemplates, setAvailableTemplates] = useState<any[]>([]);
  const [selectedTheme, setSelectedTheme] = useState<CertificateThemeId>('royal_gold');
  const [customAccentColor, setCustomAccentColor] = useState<string>('');
  const [certLang, setCertLang] = useState<'ar' | 'en'>('ar');
  const [originalTheme, setOriginalTheme] = useState<CertificateThemeId>('royal_gold');
  const [originalLang, setOriginalLang] = useState<'ar' | 'en'>('ar');
  const [copied, setCopied] = useState(false);
  const [isDownloadingImg, setIsDownloadingImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const certDocRef = useRef<HTMLDivElement>(null);
  const verifyHostRef = useRef<HTMLDivElement>(null);
  const [verifyFitScale, setVerifyFitScale] = useState<number>(0.72);

  useEffect(() => {
    if (recordType !== 'certificate') return;
    const updateScale = () => {
      const host = verifyHostRef.current;
      if (!host) return;
      const availableW = Math.max(260, host.clientWidth - 8);
      setVerifyFitScale(Math.min(1, availableW / A4_LANDSCAPE_PX.width));
    };
    updateScale();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && verifyHostRef.current) {
      ro = new ResizeObserver(updateScale);
      ro.observe(verifyHostRef.current);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      if (ro) ro.disconnect();
    };
  }, [recordType]);

  useEffect(() => {
    const verifyRecord = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams(window.location.search);
        const verifyReceipt = params.get('verifyReceipt') || params.get('receipt');
        const verifyId = params.get('verify') || params.get('id') || params.get('serial');
        const verifyAttestation = params.get('attestation');

        if (verifyReceipt) {
          let found: any = null;
          try {
            const pubRes = await request<{ success: boolean; payment?: any }>(
              `/public/verify-receipt/${encodeURIComponent(verifyReceipt)}`
            );
            if (pubRes?.success && pubRes.payment) {
              found = pubRes.payment;
            }
          } catch {}

          if (!found) {
            const payments = await api.getPayments({}).catch(() => []);
            found = (payments || []).find(
              (p: any) =>
                String(p.receiptNumber) === String(verifyReceipt) ||
                String(p.id) === String(verifyReceipt)
            );
          }

          if (found) {
            setRecordType('receipt');
            setRecordData(found);
          } else {
            try {
              const cached = localStorage.getItem('nagah_payments');
              if (cached) {
                const parsed = JSON.parse(cached);
                const match = parsed.find(
                  (p: any) =>
                    String(p.receiptNumber) === String(verifyReceipt) ||
                    String(p.id) === String(verifyReceipt)
                );
                if (match) {
                  setRecordType('receipt');
                  setRecordData(match);
                } else {
                  setErrorMsg('عذراً، لم يتم العثور على إيصال السداد برقم السند المطلوب.');
                  setRecordType('not_found');
                }
              } else {
                setErrorMsg('عذراً، لم يتم العثور على إيصال السداد برقم السند المطلوب.');
                setRecordType('not_found');
              }
            } catch {
              setErrorMsg('عذراً، لم يتم العثور على إيصال السداد برقم السند المطلوب.');
              setRecordType('not_found');
            }
          }
        } else if (verifyId || verifyAttestation) {
          const targetKey = String(verifyId || verifyAttestation || '').trim();
          let verifiedCert: any = null;
          let verifiedAttestation: any = null;
          let branding: any = null;
          let templatesList: any[] = [];
          try {
            const verifyRes = await request<{
              success: boolean;
              recordType?: 'certificate' | 'attestation';
              certificate?: any;
              attestation?: any;
              centerBranding?: any;
              availableTemplates?: any[];
            }>(`/certificates/verify/${encodeURIComponent(targetKey)}`);
            if (verifyRes?.success) {
              branding = verifyRes.centerBranding || null;
              if (verifyRes.recordType === 'attestation' && verifyRes.attestation) {
                verifiedAttestation = verifyRes.attestation;
              } else if (verifyRes.certificate) {
                verifiedCert = verifyRes.certificate;
                templatesList = Array.isArray(verifyRes.availableTemplates) ? verifyRes.availableTemplates : [];
              }
            }
          } catch {}

          if (verifiedAttestation) {
            setRecordType('attestation');
            setRecordData(verifiedAttestation);
            setCenterBranding(branding);
          } else {
            if (!verifiedCert && verifyId) {
              const certs = await api.getCertificates().catch(() => []);
              const key = targetKey.toLowerCase();
              verifiedCert = (certs || []).find(
                (c: any) =>
                  String(c.id || '').trim().toLowerCase() === key ||
                  String(c.serialNumber || '').trim().toLowerCase() === key ||
                  String(c.certificateNumber || '').trim().toLowerCase() === key ||
                  String(c.code || '').trim().toLowerCase() === key
              );
            }

            if (!verifiedCert && verifyId) {
              try {
                const cached = localStorage.getItem('nagah_certificates') || localStorage.getItem('certificates');
                if (cached) {
                  const parsed = JSON.parse(cached);
                  const key = targetKey.toLowerCase();
                  verifiedCert = parsed.find(
                    (c: any) =>
                      String(c.id || '').trim().toLowerCase() === key ||
                      String(c.serialNumber || '').trim().toLowerCase() === key ||
                      String(c.certificateNumber || '').trim().toLowerCase() === key ||
                      String(c.code || '').trim().toLowerCase() === key
                  );
                }
              } catch {}
            }

            if (verifiedCert) {
              const initTheme = mapTemplateThemeToLightThemeId(verifiedCert.templateTheme || 'royal_gold');
              const initLang: 'ar' | 'en' = verifiedCert.language === 'en' ? 'en' : 'ar';
              setRecordType('certificate');
              setRecordData(verifiedCert);
              setCenterBranding(branding);
              setAvailableTemplates(templatesList);
              setOriginalTheme(initTheme);
              setSelectedTheme(initTheme);
              setOriginalLang(initLang);
              setCertLang(initLang);
              setCustomAccentColor('');
            } else {
              setErrorMsg('عذراً، لم يتم العثور على الشهادة أو الإفادة برقم التحقق المطلوب.');
              setRecordType('not_found');
            }
          }
        } else {
          setErrorMsg('لم يتم توفير رقم تحقق أو سند صالح في الرابط.');
          setRecordType('not_found');
        }
      } catch (err: any) {
        setErrorMsg('حدث خطأ أثناء التحقق من السند أو المستند: ' + (err?.message || 'خطأ غير معروف'));
        setRecordType('not_found');
      } finally {
        setLoading(false);
      }
    };

    verifyRecord();
  }, []);

  const displayNameRaw = recordData?.traineeName || recordData?.studentName || 'غير محدد';
  const displayCode = recordData?.traineeCode || recordData?.studentCode || '---';
  const displayCourseRaw = recordData?.courseName || 'الدورة التدريبية';
  const rawGroup = recordData?.groupName || recordData?.group || '';
  const displayGroupRaw = rawGroup && rawGroup !== 'المجموعة الأساسية' ? rawGroup : '';
  const displayBranch = recordData?.branchName || recordData?.branch || 'الفرع الرئيسي';
  const displayAmount = recordData?.amount || 0;
  const amountWords = numberToArabicWords(displayAmount);
  const verifyUrl = window.location.href;

  // Resolve bilingual certificate fields cleanly for both live A4 preview & print/PNG export
  const isEn = certLang === 'en';
  const certSerial = recordData?.serialNumber || recordData?.certificateNumber || recordData?.id || 'NAGAH-CERT';

  const isCompletionCert = Boolean(
    recordData?.type === 'achievement' ||
      recordData?.type === 'completion' ||
      String(recordData?.certificateTitle || '').includes('إتمام') ||
      String(recordData?.awardTitle || '').includes('إتمام')
  );
  const hideGroup = Boolean(isCompletionCert || recordData?.isDifferentCourse || recordData?.isCustomCourse);

  const resolvedTraineeName = isEn
    ? recordData?.traineeNameEn ||
      (!hasArabicText(displayNameRaw) ? displayNameRaw : transliterateArabicToEnglish(displayNameRaw))
    : displayNameRaw;

  const resolvedCourseName = isEn
    ? recordData?.courseNameEn ||
      (!hasArabicText(displayCourseRaw) ? displayCourseRaw : translateCourseToEnglish(displayCourseRaw))
    : displayCourseRaw;

  const resolvedGroupName = hideGroup
    ? ''
    : isEn
    ? recordData?.groupNameEn ||
      (!hasArabicText(displayGroupRaw) ? displayGroupRaw : transliterateArabicToEnglish(displayGroupRaw))
    : displayGroupRaw;

  const rawTrainer = recordData?.trainerName || 'المحاضر المشرف';
  const resolvedTrainerName = isEn
    ? recordData?.trainerNameEn ||
      (!hasArabicText(rawTrainer) ? rawTrainer : translateTrainerToEnglish(rawTrainer))
    : rawTrainer;

  const rawManager = recordData?.managerName || centerBranding?.managerName || 'د. محمد رمضان بخيت';
  const resolvedManagerName = isEn
    ? recordData?.managerNameEn || (!hasArabicText(rawManager) ? rawManager : 'Dr. Mohamed Ramadan Bkeet')
    : rawManager;

  const certTitleAr =
    recordData?.certificateTitle ||
    (recordData?.type === 'excellence' || String(recordData?.grade || '').includes('وسام')
      ? 'وسام تميز وتفوق ملكي'
      : recordData?.type === 'appreciation'
      ? 'شهادة شكر وتقدير معتمدة'
      : 'شهادة إنجاز واجتياز معتمدة');

  const certTitleEn =
    recordData?.certificateTitleEn ||
    (recordData?.type === 'excellence' || String(recordData?.grade || '').includes('وسام')
      ? 'Medal of Excellence'
      : recordData?.type === 'achievement' || isCompletionCert
      ? 'Certificate of Completion'
      : 'Certificate of Appreciation');

  const resolvedCertTitle = isEn ? certTitleEn : certTitleAr;

  const rawAward = recordData?.awardTitle || recordData?.grade || '';
  const resolvedAwardTitle = isEn
    ? recordData?.awardTitleEn ||
      (rawAward && !hasArabicText(rawAward) ? rawAward : translateGradeToEnglish(rawAward || 'Excellence'))
    : rawAward;

  const rawDetails = recordData?.lectureTitle || recordData?.durationText || recordData?.grade || '';
  const resolvedDetailsText = isEn
    ? recordData?.lectureTitleEn ||
      (rawDetails && !hasArabicText(rawDetails)
        ? rawDetails
        : rawDetails.includes('ساعة')
        ? translateHoursToEnglish(rawDetails)
        : translateGradeToEnglish(rawDetails || 'Distinction'))
    : rawDetails;

  const rawPraiseAr =
    recordData?.customPraise ||
    recordData?.certificateText ||
    (recordData?.type === 'appreciation' || recordData?.type === 'excellence'
      ? `تقديراً لتفوقه وتميزه واستحقاقه ${recordData?.awardTitle || recordData?.grade || ''} في ${recordData?.lectureTitle || recordData?.durationText || displayCourseRaw}`
      : `تشهد إدارة مركز النجاح للتدريب والاستشارات بأن المتدرب قد اجتاز بنجاح البرنامج التدريبي (${displayCourseRaw}) بتقدير ${recordData?.grade || 'امتياز'}.`);

  const defaultPraiseEn =
    recordData?.score !== undefined && recordData?.totalMarks
      ? `In recognition of outstanding academic performance and achieving (${recordData.score}/${recordData.totalMarks}) in ${resolvedCourseName}.`
      : recordData?.type === 'appreciation' || recordData?.type === 'excellence'
      ? `In recognition of exceptional performance, dedication, and earning (${resolvedAwardTitle}) in ${resolvedCourseName}.`
      : `This is to certify that the trainee has successfully completed the training program (${resolvedCourseName}) with distinction (${resolvedAwardTitle}).`;

  const resolvedPraiseText = isEn
    ? recordData?.customPraiseEn ||
      (recordData?.customPraise && !hasArabicText(recordData.customPraise) ? recordData.customPraise : defaultPraiseEn)
    : rawPraiseAr;

  const resolvedCenterName = isEn
    ? centerBranding?.centerNameEn || 'Nagah Training & Consulting Center'
    : centerBranding?.centerName || 'مركز النجاح للتدريب والاستشارات';

  const isCustomized =
    selectedTheme !== originalTheme || certLang !== originalLang || Boolean(customAccentColor);

  const handleResetCustomization = () => {
    setSelectedTheme(originalTheme);
    setCertLang(originalLang);
    setCustomAccentColor('');
  };

  const handlePrint = () => {
    if (recordType === 'certificate' && recordData) {
      const html = buildA4CertificateStandaloneHtml({
        ...recordData,
        templateTheme: selectedTheme,
        customAccentColor: customAccentColor || undefined,
        language: certLang,
        isEnglish: isEn,
        certificateTitle: certTitleAr,
        certificateTitleEn: certTitleEn,
        traineeName: resolvedTraineeName,
        traineeCode: displayCode !== '---' ? displayCode : '',
        courseName: resolvedCourseName,
        groupName: resolvedGroupName,
        awardTitle: resolvedAwardTitle,
        grade: resolvedAwardTitle,
        customPraise: resolvedPraiseText,
        lectureTitle: resolvedDetailsText,
        trainerName: resolvedTrainerName,
        managerName: resolvedManagerName,
        logoUrl: centerBranding?.logoUrl,
        signatureImageUrl: centerBranding?.signatureImageUrl,
        trainerSignatureUrl: centerBranding?.trainerSignatureUrl,
        sealImageUrl: centerBranding?.sealImageUrl,
        centerName: resolvedCenterName,
        verifyUrl
      });
      printCertificateHtmlAsA4(
        html,
        `${isEn ? 'Certificate' : 'شهادة'} - ${resolvedTraineeName} (${certSerial})`,
        isEn ? 'ltr' : 'rtl'
      );
      return;
    }
    window.print();
  };

  const handleDownloadCertificateImage = async () => {
    if (!certDocRef.current || !recordData) return;
    setIsDownloadingImg(true);
    try {
      const canvas = await captureA4CertificateToCanvas(certDocRef.current, 2);
      if (!canvas) throw new Error('capture failed');
      const link = document.createElement('a');
      const prefix = isEn ? 'Certificate' : 'شهادة_معتمدة';
      const safeName = (resolvedTraineeName || 'trainee').replace(/\s+/g, '_');
      link.download = `${prefix}_${safeName}_${certSerial}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    } catch {
    } finally {
      setIsDownloadingImg(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const serial = recordData?.serialNumber || recordData?.certificateNumber || recordData?.receiptNumber || recordData?.id || '';
    const text =
      `🏛️ *مركز النجاح للتدريب والاستشارات*\n` +
      `✅ *تأكيد التحقق الإلكتروني الرسمي للمستند*\n` +
      (serial ? `🔒 *الرقم التسلسلي:* ${serial}\n` : '') +
      `🔗 *رابط فحص واعتماد المستند وصورته:*\n${window.location.href}\n\n` +
      `تم التحقق من صحة المستند بنجاح من السحابة المركزية. 🌟`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case 'vodafone_cash':
        return 'فودافون كاش (Vodafone Cash)';
      case 'instapay':
        return 'انستا باي (InstaPay)';
      case 'bank_transfer':
        return 'تحويل بنكي';
      case 'visa':
        return 'بطاقة إلكترونية / فيزا';
      case 'cash':
      default:
        return 'نقداً الخزينة';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 text-slate-800 gap-4">
        <div className="w-12 h-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-amber-700">جاري التحقق من صحة المستند من السحابة المركزية...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col justify-between print:bg-white print:text-black overflow-y-auto" dir="rtl">
      {/* Top Bar (Hidden on Print) */}
      <header className="bg-white border-b border-slate-200 p-3 sm:p-4 flex items-center justify-between px-4 sm:px-6 shadow-sm print:hidden shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 font-black">
            🏛️
          </div>
          <div>
            <h1 className="font-black text-xs sm:text-sm text-slate-900">بوابة التحقق المركزي والمستندات المعتمدة</h1>
            <p className="text-[10px] sm:text-[11px] text-slate-500">مركز النجاح للتدريب والاستشارات - Nagah Training & Consulting</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {recordType === 'certificate' && recordData && (
            <button
              onClick={handleDownloadCertificateImage}
              disabled={isDownloadingImg}
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloadingImg ? 'جاري التجهيز...' : 'تحميل صورة المستند'}</span>
            </button>
          )}
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-300 shadow-xs whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4 text-amber-600" />
            <span>{recordType === 'certificate' ? 'طباعة / حفظ PDF A4' : 'طباعة'}</span>
          </button>
          <button
            onClick={handleCopyLink}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-300 shadow-xs whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-sky-600" />}
            <span>{copied ? 'تم النسخ!' : 'نسخ الرابط'}</span>
          </button>
          <button
            onClick={handleShareWhatsApp}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md whitespace-nowrap shrink-0"
          >
            <Share2 className="w-4 h-4" />
            <span>واتساب</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-md whitespace-nowrap shrink-0"
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => {
              window.close();
              setTimeout(() => {
                if (!window.closed) {
                  if (window.history.length > 1) {
                    window.history.back();
                  } else {
                    onBack();
                  }
                }
              }, 120);
            }}
            className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0"
            title="إغلاق المعاينة"
            aria-label="إغلاق المعاينة"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* Main Content Area with Natural Scroll */}
      <main className="flex-1 p-4 sm:p-8 flex flex-col items-center justify-start overflow-y-auto">
        <div
          className={`w-full ${
            recordType === 'certificate' ? 'max-w-5xl' : 'max-w-lg'
          } bg-white border border-slate-300 rounded-3xl p-5 sm:p-8 shadow-2xl relative print:shadow-none print:border-none my-4 space-y-5`}
        >
          {/* Authenticity Verified Banner (Hidden on print) */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center gap-3 print:hidden">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-emerald-800 font-black text-xs sm:text-sm">سند ومستند رسمي معتمد وموثق إلكترونياً</h3>
              <p className="text-[10px] sm:text-[11px] text-emerald-700">تم التحقق من صحة هذا السند ومطابقة الرقم التسلسلي والنص في السحابة المركزية لمركز النجاح.</p>
            </div>
          </div>

          {recordType === 'receipt' && recordData ? (
            <div className="space-y-4 text-slate-900">
              {/* Receipt Header */}
              <div className="flex items-start justify-between border-b-2 border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center font-black text-slate-950 text-xl shadow-md border border-amber-600">
                    🏛️
                  </div>
                  <div>
                    <h2 className="text-base font-black text-slate-900">مركز النجاح للتدريب والاستشارات</h2>
                    <p className="text-[11px] text-slate-500 font-bold">إدارة الشؤون المالية والخزينة العامة • فرع {displayBranch}</p>
                  </div>
                </div>

                <div className="text-left dir-ltr">
                  <span className="text-[9px] font-black text-amber-700 block uppercase tracking-wider">OFFICIAL RECEIPT</span>
                  <span className="font-mono font-black text-sm text-slate-900">#{recordData.receiptNumber || recordData.id}</span>
                  <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5 justify-end">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{recordData.date || new Date().toLocaleDateString('ar-EG')}</span>
                  </div>
                </div>
              </div>

              {/* Student & Course Info Grid */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">اسم المتدرب والطالب:</span>
                  <span className="font-black text-slate-900 text-sm">{displayNameRaw}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">كود المتدرب:</span>
                  <span className="font-mono font-bold text-amber-700 text-sm">{displayCode}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">المجموعة التدريبية:</span>
                  <span className="font-bold text-cyan-800">{displayGroupRaw || 'المجموعة الأساسية'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">الدورة التدريبية:</span>
                  <span className="font-bold text-slate-800">{displayCourseRaw}</span>
                </div>
              </div>

              {/* Amount Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 border border-emerald-300 space-y-1.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800">المبلغ المسدد المقبوض:</span>
                  <span className="text-2xl font-black font-mono text-emerald-700 dir-ltr">{displayAmount} EGP</span>
                </div>
                <p className="text-xs text-emerald-900 font-semibold italic border-t border-emerald-200 pt-1.5">
                  تفقيط المبلغ: ({amountWords}) لا غير
                </p>
              </div>

              {/* Financial Status Breakdown Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block mb-0.5">عن شهر / فترة:</span>
                  <span className="font-bold text-amber-700">{recordData.targetMonth || recordData.month || 'الشهر الحالي'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block mb-0.5">طريقة السداد:</span>
                  <span className="font-bold text-slate-800">{getMethodLabel(recordData.paymentMethod)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block mb-0.5">مسدد حتى نهاية الشهر:</span>
                  <span className="font-bold text-emerald-700 dir-ltr">
                    {(() => {
                      const d = resolveDisplayNextDueDate(recordData);
                      const parts = d.split('-');
                      return parts.length === 3
                        ? `${parseInt(parts[2], 10)}/${parseInt(parts[1], 10)}/${parts[0]}`
                        : d;
                    })()}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block mb-0.5">الحالة والمديونية:</span>
                  <span className="font-bold text-emerald-700">
                    {recordData.remainingAmount && recordData.remainingAmount > 0 ? `${recordData.remainingAmount} ج.م متبقي` : 'خالص بالكامل (0 مديونية) ✓'}
                  </span>
                </div>
              </div>

              {/* Footer Stamp & QR Code Section */}
              <div className="pt-3 border-t border-dashed border-slate-300 flex items-center justify-between gap-4 mt-2">
                <div className="space-y-1 text-right">
                  <p className="text-[11px] font-bold text-emerald-700">حالة السند: معتمد ومسدد بالخزينة المركزية ✅</p>
                  <p className="text-[10px] text-slate-500">تم الحفظ والأرشفة السحابية بنجاح عبر النظام الآمن.</p>
                  <p className="text-[9px] font-mono text-slate-400 mt-1">ID: {recordData.id}</p>
                </div>
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-16 h-16 bg-white p-1 rounded-lg border border-slate-300 shadow-xs flex items-center justify-center">
                    <LocalQrCode
                      value={verifyUrl}
                      size={120}
                      alt="QR Verification"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-[8px] font-bold text-slate-500 mt-1">امسح للتحقق الرقمي</span>
                </div>
              </div>

              <div className="flex justify-center pt-1">
                <div className="opacity-95 transform -rotate-3 scale-95">
                  <OfficialSealBadge className="w-20 h-20" />
                </div>
              </div>
            </div>
          ) : recordType === 'certificate' && recordData ? (
            <div className="space-y-6 text-slate-900">
              {/* 1. Structured Verified Certificate Details (Synced with Selected Language) */}
              <div
                dir={isEn ? 'ltr' : 'rtl'}
                className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs print:hidden"
              >
                <div className="flex items-start gap-2.5">
                  <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {isEn ? 'Document / Certificate Type' : 'نوع المستند / الشهادة:'}
                    </span>
                    <span className="font-black text-slate-900 text-sm">{resolvedCertTitle}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Hash className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {isEn ? 'Official Serial Number' : 'رقم التسلسل الرسمي المعتمد (Serial Number):'}
                    </span>
                    <span className="font-mono font-black text-amber-700 text-sm select-all">{certSerial}</span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">
                    {isEn ? 'Recipient Trainee' : 'اسم المتدرب المكرم:'}
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-slate-900 text-sm">{resolvedTraineeName}</span>
                    {displayCode !== '---' && (
                      <span className="text-[11px] font-mono text-amber-800 font-bold">
                        · {isEn ? 'ID' : 'كود'}: {displayCode}
                      </span>
                    )}
                    {resolvedGroupName && (
                      <span className="text-[11px] text-slate-600 font-semibold">
                        · {isEn ? 'Group' : 'المجموعة'}: {resolvedGroupName}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">
                    {isEn ? 'Program & Issue Date' : 'الدورة / التقدير / التاريخ:'}
                  </span>
                  <span className="font-bold text-slate-800">{resolvedCourseName}</span>
                  {recordData.issueDate && (
                    <span className="text-[11px] text-slate-500 mx-2 font-mono">· {recordData.issueDate}</span>
                  )}
                </div>
                <div className="md:col-span-2 p-3 rounded-xl bg-white border border-amber-200 space-y-1">
                  <span className="text-[10px] text-amber-700 font-black flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Official Verified Statement' : 'النص الرسمي المعتمد والمدون في الشهادة:'}</span>
                  </span>
                  {resolvedAwardTitle && (
                    <p className="font-black text-amber-900 text-xs">{resolvedAwardTitle}</p>
                  )}
                  <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">{resolvedPraiseText}</p>
                </div>
              </div>

              {/* 2. Interactive Design, Color & Language Customizer (Hidden on print) */}
              <section
                aria-label="تخصيص تصميم ولون ولغة الشهادة"
                className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 print:hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900">
                      تخصيص تصميم الشهادة ولونها ولغتها قبل الطباعة والحفظ
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      اختر اللغة والتصميم أو اللون المفضل لديك وسيتم تطبيقها فوراً على المعاينة والطباعة A4 وتنزيل الصورة.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {isCustomized && (
                      <button
                        type="button"
                        onClick={handleResetCustomization}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>استعادة الأصل</span>
                      </button>
                    )}

                    {/* Language Segmented Switch */}
                    <div
                      role="group"
                      aria-label="لغة الشهادة"
                      className="inline-flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl border border-slate-300/70"
                    >
                      <span className="px-2 text-[11px] font-bold text-slate-600 flex items-center gap-1 whitespace-nowrap">
                        <Languages className="w-3.5 h-3.5 text-slate-500" />
                        <span>اللغة:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCertLang('ar')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          certLang === 'ar'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        العربية
                      </button>
                      <button
                        type="button"
                        onClick={() => setCertLang('en')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          certLang === 'en'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>
                </div>

                {/* Design Presets Grid (All 9 Official Layouts) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                      <LayoutTemplate className="w-3.5 h-3.5 text-amber-600" />
                      <span>التصميمات المتاحة للشهادة ({Object.keys(CERTIFICATE_LIGHT_THEMES).length} تصميمات):</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                    {(Object.values(CERTIFICATE_LIGHT_THEMES) as Array<(typeof CERTIFICATE_LIGHT_THEMES)[CertificateThemeId]>).map(
                      (themeItem) => {
                        const isActive = selectedTheme === themeItem.id;
                        return (
                          <button
                            key={themeItem.id}
                            type="button"
                            onClick={() => {
                              setSelectedTheme(themeItem.id);
                              setCustomAccentColor('');
                            }}
                            title={themeItem.shortDesc}
                            className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center transition-all cursor-pointer ${
                              isActive
                                ? 'bg-white border-amber-600 ring-2 ring-amber-500/30 shadow-sm'
                                : 'bg-white/70 hover:bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span
                              className="w-full h-4 rounded-md border border-slate-200 shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${themeItem.swatchPrimary} 0%, ${themeItem.swatchSecondary} 100%)`
                              }}
                            />
                            <span className="text-[10px] font-bold text-slate-800 leading-tight whitespace-nowrap truncate max-w-full">
                              {isEn ? THEME_LABELS_EN[themeItem.id] : themeItem.shortLabel}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Custom Center Templates (if defined in database) */}
                {availableTemplates.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-200/70">
                    <span className="text-[11px] font-bold text-slate-600 block">قوالب المركز الإضافية:</span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {availableTemplates.map((tmpl) => {
                        const mappedId = mapTemplateThemeToLightThemeId(tmpl.theme);
                        const isMatched =
                          selectedTheme === mappedId &&
                          (!tmpl.primaryColor || customAccentColor === tmpl.primaryColor);
                        return (
                          <button
                            key={tmpl.id}
                            type="button"
                            onClick={() => {
                              setSelectedTheme(mappedId);
                              if (tmpl.primaryColor && /^#[0-9a-fA-F]{3,6}$/.test(tmpl.primaryColor)) {
                                setCustomAccentColor(tmpl.primaryColor);
                              } else {
                                setCustomAccentColor('');
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                              isMatched
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {tmpl.primaryColor && (
                              <span
                                className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                                style={{ backgroundColor: tmpl.primaryColor }}
                              />
                            )}
                            <span>{tmpl.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quick Color Accent Override */}
                <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-slate-200/70">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-black text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
                      <Palette className="w-3.5 h-3.5 text-amber-600" />
                      <span>لون الشهادة والإطار:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCustomAccentColor('')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        !customAccentColor
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      لون التصميم الافتراضي
                    </button>
                    {QUICK_COLOR_PRESETS.map((preset) => {
                      const active = customAccentColor.toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setCustomAccentColor(preset.hex)}
                          title={isEn ? preset.labelEn : preset.labelAr}
                          aria-label={preset.labelAr}
                          className={`w-6 h-6 rounded-lg border-2 transition-transform cursor-pointer shrink-0 ${
                            active ? 'scale-110 border-slate-900 ring-2 ring-amber-500/40' : 'border-white shadow-xs hover:scale-105'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        />
                      );
                    })}
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 cursor-pointer hover:bg-slate-100 whitespace-nowrap shrink-0">
                      <input
                        type="color"
                        value={customAccentColor || CERTIFICATE_LIGHT_THEMES[selectedTheme].swatchPrimary}
                        onChange={(e) => setCustomAccentColor(e.target.value)}
                        className="w-4 h-4 rounded border-0 p-0 cursor-pointer bg-transparent"
                      />
                      <span>لون مخصص</span>
                    </label>
                  </div>
                </div>
              </section>

              {/* 3. Live Official Certificate Document Preview (Image of the Document Itself) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1 gap-2 flex-wrap print:hidden">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>
                      معاينة المستند الرسمي المعتمد (نسخة طبق الأصل A4 ·{' '}
                      {isEn ? 'English' : 'العربية'})
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadCertificateImage}
                      disabled={isDownloadingImg}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isDownloadingImg ? 'جاري التحميل...' : 'حفظ كصورة PNG'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>طباعة / حفظ PDF (A4)</span>
                    </button>
                  </div>
                </div>

                {/* Canonical Bright Full-Bleed A4 Landscape Certificate Document (1123×794 = 297:210) */}
                {(() => {
                  const scaledW = Math.round(A4_LANDSCAPE_PX.width * verifyFitScale);
                  const scaledH = Math.round(A4_LANDSCAPE_PX.height * verifyFitScale);
                  return (
                    <div ref={verifyHostRef} className="w-full flex justify-center items-start overflow-hidden py-1">
                      <div
                        className="relative shrink-0 shadow-xl border border-slate-300/80 bg-white overflow-hidden"
                        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
                      >
                        <CertificateA4Sheet
                          sheetRef={certDocRef}
                          scale={verifyFitScale}
                          themeId={selectedTheme}
                          customAccentColor={customAccentColor || undefined}
                          isEnglish={isEn}
                          certificateType={recordData.type || 'appreciation'}
                          certificateTitle={certTitleAr}
                          certificateTitleEn={certTitleEn}
                          traineeName={resolvedTraineeName}
                          traineeCode={displayCode !== '---' ? displayCode : ''}
                          traineePhoto={recordData.traineePhoto || ''}
                          showTraineePhoto={Boolean(recordData.traineePhoto)}
                          groupName={resolvedGroupName}
                          courseName={resolvedCourseName}
                          detailsText={resolvedDetailsText}
                          awardTitle={resolvedAwardTitle}
                          praiseText={resolvedPraiseText}
                          trainerName={resolvedTrainerName}
                          managerName={resolvedManagerName}
                          serialNumber={certSerial}
                          issueDate={recordData.issueDate || '—'}
                          pointsEarned={recordData.pointsEarned}
                          starsCount={recordData.starsCount || 5}
                          verifyUrl={verifyUrl}
                          centerLogo={centerBranding?.logoUrl || '/icon-512.png'}
                          centerName={resolvedCenterName}
                          trainerSignatureUrl={centerBranding?.trainerSignatureUrl}
                          managerSignatureUrl={centerBranding?.signatureImageUrl}
                          sealImageUrl={centerBranding?.sealImageUrl}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : recordType === 'attestation' && recordData ? (
            <div className="space-y-4 text-slate-900">
              <div className="flex items-start justify-between border-b-2 border-amber-200 pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={centerBranding?.logoUrl || '/icon-512.png'}
                    alt="شعار المركز"
                    className="w-12 h-12 rounded-2xl object-contain bg-white border border-amber-300 p-1 shadow-xs"
                  />
                  <div>
                    <h2 className="text-base font-black text-slate-900">
                      {centerBranding?.centerName || 'مركز النجاح للتدريب والاستشارات'}
                    </h2>
                    <p className="text-[11px] text-amber-700 font-bold">إفادة رسمية معتمدة لتنفيذ برنامج تدريبي / محاضرة</p>
                  </div>
                </div>
                <div className="text-left font-mono text-xs">
                  <span className="text-[10px] text-slate-500 block">رقم القيد</span>
                  <span className="font-black text-amber-700 select-all">{recordData.attestationNumber || recordData.id}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">عنوان الإفادة / البرنامج:</span>
                  <span className="font-black text-slate-900 text-sm">{recordData.title || 'إفادة تنفيذ تدريب'}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">اسم المدرب المعتمد:</span>
                    <span className="font-black text-indigo-700 text-sm">{recordData.trainerName || 'مدرب معتمد'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">كود المدرب:</span>
                    <span className="font-mono font-bold text-slate-800">{recordData.trainerCode || '—'}</span>
                  </div>
                  {recordData.courseName && (
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block">الدورة التدريبية:</span>
                      <span className="font-bold text-slate-800">{recordData.courseName}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block">تاريخ التنفيذ والساعات:</span>
                    <span className="font-bold text-slate-800 font-mono">
                      {recordData.executionDate || '—'} ({recordData.hoursCount || 0} ساعة)
                    </span>
                  </div>
                </div>
                {recordData.branchName && (
                  <div className="pt-1 border-t border-slate-200 text-[11px] text-slate-600">
                    الفرع المعتمد للتنفيذ: <strong className="text-slate-900">{recordData.branchName}</strong>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-dashed border-slate-300">
                <div className="text-right space-y-1">
                  <p className="text-xs font-black text-emerald-700">تم التحقق من صحة الإفادة وتوثيقها بالنظام ✅</p>
                  <p className="text-[11px] text-slate-500">
                    اعتماد: {centerBranding?.managerName || 'د. محمد رمضان بخيت'}
                  </p>
                </div>
                <div className="w-16 h-16 bg-white p-1 rounded-xl border border-slate-300 shadow-xs">
                  <LocalQrCode value={verifyUrl} size={120} alt="Attestation QR" className="w-full h-full object-contain" />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto text-xl font-black">
                ❌
              </div>
              <h3 className="text-base font-black text-slate-900">المستند غير موجود أو الرابط غير صالح</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">{errorMsg || 'تأكد من صحة الرابط أو رقم السند المطلوب من إدارة مركز النجاح.'}</p>
            </div>
          )}
        </div>
      </main>

      {/* Footer (Hidden on print) */}
      <footer className="bg-white border-t border-slate-200 p-3 text-center text-[11px] text-slate-500 print:hidden shrink-0">
        مركز النجاح للتدريب والاستشارات - نظام الإدارة والتحقق الإلكتروني الآمن © {new Date().getFullYear()}
      </footer>
    </div>
  );
};
