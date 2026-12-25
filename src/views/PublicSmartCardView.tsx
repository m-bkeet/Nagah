import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  Home,
  Loader2,
  MessageCircle,
  Moon,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Users
} from 'lucide-react';
import { LocalQrCode } from '../components/LocalQrCode';
import { getEffectiveCenterLogo, handleLogoError } from '../utils/centerLogo';
import {
  getPublicParentPortalUrl,
  getPublicSmartCardUrl,
  getPublicStudentPortalUrl
} from '../utils/urlHelper';
import { extractStudentCodeFromScan } from '../utils/qrHelper';
import { formatArabicDateWithDay } from '../utils/paymentUtils';
import { resolveTraineePhotoUrl } from '../utils/googleDriveHelper';

interface PublicSmartCardViewProps {
  onBack: () => void;
}

interface PublicTraineeCardData {
  id: string;
  fullName: string;
  code: string;
  photoUrl?: string;
  grade?: string;
  schoolGrade?: string;
  stage?: string;
  groupName?: string;
  courseName?: string;
  branchName?: string;
  enrollmentDate?: string;
  currentPoints?: number;
}

interface CenterBrandingData {
  centerName: string;
  logoUrl: string;
  managerName: string;
  primaryPhone?: string;
}

const formatWhatsAppPhone = (raw?: string): string => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) return `2${digits}`;
  if (digits.startsWith('00')) return digits.slice(2);
  return digits;
};

export const PublicSmartCardView: React.FC<PublicSmartCardViewProps> = ({ onBack }) => {
  const initialCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    try {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get('code') || sp.get('studentCode') || '';
      return extractStudentCodeFromScan(raw) || raw.trim();
    } catch {
      return '';
    }
  }, []);

  const [lookupInput, setLookupInput] = useState(initialCode);
  const [activeCode, setActiveCode] = useState(initialCode);
  const [isLoading, setIsLoading] = useState(Boolean(initialCode));
  const [errorMsg, setErrorMsg] = useState('');
  const [trainee, setTrainee] = useState<PublicTraineeCardData | null>(null);
  const [branding, setBranding] = useState<CenterBrandingData>({
    centerName: 'مركز النجاح للتدريب والاستشارات',
    logoUrl: '/logo.png',
    managerName: 'د. محمد رمضان بخيت',
    primaryPhone: '01001500686'
  });
  const [isDarkCard, setIsDarkCard] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!activeCode) {
      setIsLoading(false);
      setTrainee(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setErrorMsg('');

    fetch(`/api/public/trainees/lookup?code=${encodeURIComponent(activeCode)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.centerBranding) {
          setBranding((prev) => ({ ...prev, ...data.centerBranding }));
        }
        if (data?.found && data?.trainee) {
          setTrainee(data.trainee);
          setErrorMsg('');
        } else {
          setTrainee(null);
          setErrorMsg('لم يتم العثور على بطاقة متدرب مطابقة لهذا الكود.');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setTrainee(null);
        setErrorMsg('تعذر الاتصال بالخادم للتحقق من البطاقة، يرجى المحاولة لاحقاً.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCode]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = extractStudentCodeFromScan(lookupInput) || lookupInput.trim();
    if (!cleaned) return;
    setActiveCode(cleaned);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'smart_card');
      url.searchParams.set('code', cleaned);
      window.history.replaceState({}, '', url.toString());
    } catch {}
  };

  const smartCardUrl = useMemo(() => getPublicSmartCardUrl(trainee?.code || activeCode), [trainee?.code, activeCode]);
  const studentPortalUrl = useMemo(() => getPublicStudentPortalUrl(trainee?.code || activeCode), [trainee?.code, activeCode]);
  const parentPortalUrl = useMemo(() => getPublicParentPortalUrl(trainee?.code || activeCode), [trainee?.code, activeCode]);

  const centerWhatsAppHref = useMemo(() => {
    const waPhone = formatWhatsAppPhone(branding.primaryPhone);
    if (!waPhone) return '';
    const msg = trainee
      ? `مرحباً إدارة ${branding.centerName}، أتواصل معكم بخصوص المتدرب (${trainee.fullName} - كود: ${trainee.code}).`
      : `مرحباً إدارة ${branding.centerName}.`;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
  }, [branding.primaryPhone, branding.centerName, trainee]);

  const resolvedPhoto = useMemo(() => {
    if (!trainee?.photoUrl) return '';
    return resolveTraineePhotoUrl(trainee.photoUrl) || '';
  }, [trainee?.photoUrl]);

  const formattedEnrollment = useMemo(() => {
    const raw = trainee?.enrollmentDate;
    if (!raw) return 'مسجل ومفعل بالنظام';
    try {
      return formatArabicDateWithDay(raw);
    } catch {
      return raw;
    }
  }, [trainee?.enrollmentDate]);

  const handleCopySmartLink = async () => {
    try {
      await navigator.clipboard.writeText(smartCardUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {}
  };

  const centerLogo = getEffectiveCenterLogo(branding.logoUrl);

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-gradient-to-br from-slate-50 via-amber-50/35 to-indigo-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 text-slate-900 dark:text-slate-100 py-5 px-3 sm:px-6 print:bg-white print:p-0"
    >
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-2.5 shadow-sm print:hidden">
          <div className="flex items-center gap-2.5">
            <img
              src={centerLogo}
              alt={branding.centerName}
              onError={handleLogoError}
              className="w-9 h-9 rounded-xl object-contain bg-white p-1 border border-amber-400/50"
            />
            <div>
              <h1 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                البطاقة الذكية التفاعلية للمتدرب
              </h1>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {branding.centerName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDarkCard((v) => !v)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
              title={isDarkCard ? 'الوضع الفاتح للبطاقة' : 'الوضع الليلي للبطاقة'}
            >
              {isDarkCard ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>الرئيسية</span>
            </button>
          </div>
        </div>

        {/* Code Lookup Box if empty or user wants to verify another code */}
        {(!activeCode || errorMsg) && (
          <form
            onSubmit={handleSearchSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-2.5 print:hidden"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="أدخل كود المتدرب لعرض البطاقة التفاعلية (مثال: A01)..."
                className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shrink-0"
            >
              عرض البطاقة الذكية
            </button>
          </form>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center space-y-3 shadow-lg">
            <Loader2 className="w-9 h-9 text-amber-500 animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
              جاري التحقق من البطاقة الذكية المعتمدة...
            </p>
          </div>
        )}

        {/* Not Found / Error */}
        {!isLoading && errorMsg && (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-3xl p-6 text-center space-y-3">
            <p className="text-sm font-black text-rose-700 dark:text-rose-300">{errorMsg}</p>
            <p className="text-xs text-rose-600/80 dark:text-rose-400">
              تأكد من صحة كود المتدرب أو تواصل مع إدارة المركز للمساعدة.
            </p>
          </div>
        )}

        {/* Verified Interactive Card */}
        {!isLoading && trainee && (
          <>
            <div
              className={`relative overflow-hidden rounded-3xl border-2 shadow-2xl p-4 sm:p-5 transition-all print:shadow-none ${
                isDarkCard
                  ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 border-amber-500/80'
                  : 'bg-gradient-to-br from-white via-amber-50/30 to-slate-50 text-slate-900 border-amber-500'
              }`}
            >
              {/* Header */}
              <div
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  isDarkCard
                    ? 'bg-slate-900/90 border-amber-500/40 text-white'
                    : 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 border-amber-400 text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white p-1 border-2 border-amber-300 flex items-center justify-center shrink-0">
                    <img src={centerLogo} alt={branding.centerName} onError={handleLogoError} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-amber-100 dark:text-amber-300">
                      {branding.centerName}
                    </h2>
                    <p className="text-[11px] font-bold text-white/90 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-200" />
                      <span>بطاقة العضوية الذكية المعتمدة</span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-white/20 text-white border border-white/30">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>موثقة</span>
                </span>
              </div>

              {/* Photo & Official Code */}
              <div className="my-4 grid grid-cols-12 gap-3 items-center">
                <div className="col-span-4 sm:col-span-3 flex justify-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-amber-500 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-lg">
                    {resolvedPhoto ? (
                      <img src={resolvedPhoto} alt={trainee.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 flex items-center justify-center text-3xl font-black">
                        {trainee.fullName.charAt(0)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="col-span-8 sm:col-span-9">
                  <div
                    className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-2 ${
                      isDarkCard
                        ? 'bg-slate-900/90 border-amber-500/40'
                        : 'bg-amber-50/70 border-amber-400/80'
                    }`}
                  >
                    <div>
                      <span className={`text-[10.5px] font-bold block ${isDarkCard ? 'text-amber-300' : 'text-slate-600'}`}>
                        كود المتدرب المعتمد:
                      </span>
                      <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono tracking-widest">
                        {trainee.code}
                      </span>
                      <div className="flex items-center gap-1 text-[10.5px] text-emerald-600 dark:text-emerald-400 font-black mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>عضوية سارية ومفعلة</span>
                      </div>
                    </div>

                    <div className="bg-amber-500/15 border border-amber-500/40 px-3 py-2 rounded-xl text-center shrink-0">
                      <div className="flex items-center justify-center gap-1 text-amber-500">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                          {trainee.currentPoints || 0}
                        </span>
                      </div>
                      <span className="text-[9.5px] font-bold text-slate-600 dark:text-slate-400">نقطة تميز</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Public Non-PII Details */}
              <div
                className={`p-4 rounded-2xl border grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs mb-4 ${
                  isDarkCard ? 'bg-slate-900/90 border-amber-500/30' : 'bg-white border-amber-200/90 shadow-xs'
                }`}
              >
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">اسم المتدرب:</span>
                  <span className="font-black text-sm sm:text-base">{trainee.fullName}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">البرنامج / الدورة:</span>
                  <span className="font-black text-amber-600 dark:text-amber-400">
                    {trainee.courseName || trainee.grade || 'الدورة التدريبية'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">المجموعة:</span>
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">
                    {trainee.groupName || 'المجموعة الأساسية'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">الفرع:</span>
                  <span className="font-bold">{trainee.branchName || 'الفرع الرئيسي'}</span>
                </div>
                <div className="col-span-2">
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">تاريخ التسجيل:</span>
                  <span className="font-bold text-sky-700 dark:text-sky-300">{formattedEnrollment}</span>
                </div>
              </div>

              {/* Offline QR & Signature */}
              <div
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  isDarkCard ? 'bg-slate-950/80 border-amber-500/30' : 'bg-white border-amber-200/90'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="bg-white p-1.5 rounded-xl border-2 border-amber-500 shrink-0 text-center">
                    <LocalQrCode
                      value={smartCardUrl}
                      size={72}
                      darkColor={isDarkCard ? '#0f172a' : '#78350f'}
                      className="w-16 h-16"
                    />
                    <span className="block text-[8px] font-black text-slate-900 mt-0.5">بطاقة ذكية</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-600 dark:text-amber-400">
                      <QrCode className="w-4 h-4" />
                      <span>رمز التحقق والحضور المباشر</span>
                    </div>
                    <p className="text-[10px] opacity-80 leading-relaxed max-w-[190px]">
                      يُمسح بالكاميرا في المعمل لتسجيل الحضور أو فتح هذه البطاقة التفاعلية فوراً.
                    </p>
                  </div>
                </div>

                <div className="text-center border-r border-slate-200 dark:border-slate-700 pr-3 shrink-0">
                  <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 block">يعتمد</span>
                  <span className="text-[9px] text-slate-500 block">مدير عام المركز</span>
                  <span className="text-xs font-black block mt-0.5">{branding.managerName}</span>
                </div>
              </div>
            </div>

            {/* Interactive Action Buttons Panel (Clickable on Web & Clickable when printed to PDF!) */}
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black flex items-center gap-2 text-slate-900 dark:text-white">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>روابط وخدمات البطاقة التفاعلية</span>
                </h3>
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  روابط سريعة قابلة للنقر
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={studentPortalUrl}
                  className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md transition-all"
                >
                  <span className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" />
                    <span>فتح بوابة المتدرب</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <a
                  href={parentPortalUrl}
                  className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-xs shadow-md transition-all"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>فتح بوابة ولي الأمر</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black text-xs border border-slate-200 dark:border-slate-700 cursor-pointer print:hidden"
                >
                  <Printer className="w-4 h-4 text-amber-500" />
                  <span>طباعة / حفظ كملف PDF</span>
                </button>

                {centerWhatsAppHref ? (
                  <a
                    href={centerWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <MessageCircle className="w-4 h-4" />
                      <span>مراسلة الإدارة واتساب</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopySmartLink}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs border border-slate-200 dark:border-slate-700 cursor-pointer print:hidden"
                  >
                    <Copy className="w-4 h-4 text-indigo-500" />
                    <span>{copiedLink ? 'تم نسخ رابط البطاقة!' : 'نسخ رابط البطاقة التفاعلية'}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={handleCopySmartLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-amber-500" />
                  <span>{copiedLink ? 'تم النسخ ✓' : 'نسخ رابط البطاقة'}</span>
                </button>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  * تسجيل الدخول بكلمة المرور أو رقم الهاتف المسجل لحماية خصوصية الطالب.
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
