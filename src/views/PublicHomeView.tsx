import React, { useState } from 'react';
import { 
  GraduationCap, 
  Users, 
  Download, 
  UserPlus, 
  HelpCircle, 
  ArrowRight, 
  BookOpen, 
  Smartphone, 
  Sparkles, 
  X, 
  Send, 
  CheckCircle2, 
  Share2,
  Laptop,
  User,
  LogIn,
  Monitor,
  ShieldCheck,
  Copy
} from 'lucide-react';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { useCenter } from '../context/CenterContext';
import { useTheme } from '../context/ThemeContext';
import { AdminPasscodeModal } from '../components/AdminPasscodeModal';
import { TrainerPasscodeModal } from '../components/TrainerPasscodeModal';
import { PlatformGuideModal } from '../components/PlatformGuideModal';
import { PublicExcellenceWall } from '../components/PublicExcellenceWall';
import { getLiveLabServerUrl, getPublicKioskUrl, isNonLiveLabHost } from '../utils/urlHelper';

interface PublicHomeViewProps {
  onNavigate: (view: string) => void;
}

export const PublicHomeView: React.FC<PublicHomeViewProps> = ({ onNavigate }) => {
  const { settings, showToast } = useCenter();
  const { isDark } = useTheme();

  const [logoTaps, setLogoTaps] = useState<number>(0);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [showAdminPasscodeModal, setShowAdminPasscodeModal] = useState<boolean>(false);
  const [showSecretLaunchModal, setShowSecretLaunchModal] = useState<boolean>(false);
  const [showTrainerPasscodeModal, setShowTrainerPasscodeModal] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [showIssueModal, setShowIssueModal] = useState<boolean>(false);

  // Visitor quick sign-in state
  const [visitorName, setVisitorName] = useState<string>('');
  const [visitorPhone, setVisitorPhone] = useState<string>('');

  // Issue report form state
  const [issueName, setIssueName] = useState('');
  const [issuePhone, setIssuePhone] = useState('');
  const [issueType, setIssueType] = useState('forgot_code');
  const [issueDetails, setIssueDetails] = useState('');
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);
  const [submittedIssueSuccess, setSubmittedIssueSuccess] = useState(false);

  const issueTypes = [
    { id: 'forgot_code', label: 'نسيت كود الطالب الخاص بي' },
    { id: 'phone_mismatch', label: 'رقم الهاتف غير مسجل أو يتطلب التحديث' },
    { id: 'portal_error', label: 'مشكلة أو خطأ تقني أثناء فتح البوابة' },
    { id: 'other', label: 'استفسار أو مشكلة أخرى' }
  ];

  const handleShareApp = () => {
    if (navigator.share) {
      navigator.share({
        title: 'النجاح بوك — مركز النجاح للتدريب والاستشارات',
        text: 'تابع إنجازات وشهادات الطلاب وبوابات معمل النجاح للتدريب',
        url: window.location.origin
      }).catch((err: any) => {
        if (err?.name === 'AbortError') return;
        navigator.clipboard?.writeText(window.location.origin).catch(() => {});
        showToast('تم نسخ رابط المنصة بنجاح! 📋', 'success');
      });
    } else {
      navigator.clipboard?.writeText(window.location.origin).catch(() => {});
      showToast('تم نسخ رابط المنصة بنجاح! 📋', 'success');
    }
  };

  const handleVisitorEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) {
      showToast('يرجى كتابة الاسم الكريم للدخول', 'warning');
      return;
    }
    try {
      localStorage.setItem('nagah_visitor_name', visitorName.trim());
      if (visitorPhone.trim()) localStorage.setItem('nagah_visitor_phone', visitorPhone.trim());
    } catch {}
    setShowLoginModal(false);
    showToast(`أهلاً وسهلاً بك يا ${visitorName.trim()} في النجاح بوك! 🌟`, 'success');
  };

  const handleSaveIssueCloud = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueName.trim() || !issuePhone.trim()) {
      showToast('يرجى كتابة اسم الطالب ورقم الهاتف', 'warning');
      return;
    }
    setIsSubmittingIssue(true);
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: issueName, phone: issuePhone, issueType, details: issueDetails })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubmittedIssueSuccess(true);
        showToast('تم إرسال بلاغك بنجاح وسيتواصل معك الدعم الفني فوراً', 'success');
      } else {
        throw new Error(data.error || 'فشل إرسال البلاغ');
      }
    } catch (e: any) {
      showToast(e.message || 'حدث خطأ أثناء الإرسال', 'error');
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  const tapTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    const openGate = () => {
      if (sessionStorage.getItem('nagah_admin_passcode_unlocked') === 'true') {
        setShowSecretLaunchModal(true);
      } else {
        setShowAdminPasscodeModal(true);
      }
    };

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('gate') === 'lab') {
        openGate();
      }
    } catch {}

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        openGate();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogoTap = () => {
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    const next = logoTaps + 1;
    if (next >= 5) {
      setLogoTaps(0);
      if (sessionStorage.getItem('nagah_admin_passcode_unlocked') === 'true') {
        setShowSecretLaunchModal(true);
      } else {
        setShowAdminPasscodeModal(true);
      }
    } else {
      setLogoTaps(next);
      tapTimerRef.current = setTimeout(() => {
        setLogoTaps(0);
      }, 3500);
    }
  };

  const hostInfo = isNonLiveLabHost();

  return (
    <div 
      className="min-h-[100dvh] w-full bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between overflow-x-hidden overflow-y-auto transition-colors duration-300 font-sans"
      dir="rtl"
    >
      {/* 1. Header: Clean, Sleek & Mobile-First */}
      <header className="shrink-0 sticky top-0 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 backdrop-blur-xl px-3 sm:px-4 py-2 shadow-xs z-30 safe-top">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          {/* Logo with 5-tap hidden admin gesture */}
          <div className="flex items-center gap-2 min-w-0">
            <div
              onClick={handleLogoTap}
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-950 p-1 border border-amber-500/40 shadow-xs flex items-center justify-center shrink-0 cursor-pointer select-none active:scale-95 transition-transform"
            >
              <img 
                src="/logo.png" 
                alt="النجاح للتدريب والاستشارات" 
                className="w-full h-full object-contain" 
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 truncate leading-tight">
                {settings?.centerName || 'النجاح للتدريب والاستشارات'}
              </h1>
              <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold truncate">
                النجاح بوك
              </p>
            </div>
          </div>

          {/* Action Buttons: Clean & Perfectly Sized */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Login & Portals Trigger */}
            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="py-1.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
              title="تسجيل الدخول وبوابات الخدمات"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>تسجيل الدخول</span>
            </button>

            <ThemeQuickSwitcher />

            <button
              onClick={handleShareApp}
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
              title="مشاركة رابط المنصة"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Main Body: Facebook Feed Only (No Clutter, No Ugly Ribbons) */}
      <main className="max-w-2xl mx-auto px-2.5 sm:px-3 py-3 flex-1 flex flex-col w-full">
        <PublicExcellenceWall
          onShowToast={showToast}
          currentUser={null}
          onOpenLoginModal={() => setShowLoginModal(true)}
        />
      </main>

      {/* 3. Footer: Simple & Clean */}
      <footer className="shrink-0 max-w-2xl mx-auto w-full px-3 py-2 text-center text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            setSubmittedIssueSuccess(false);
            setShowIssueModal(true);
          }}
          className="text-amber-600 dark:text-amber-400 hover:underline font-bold"
        >
          مساعدة ودعم فني
        </button>
        <span>© {new Date().getFullYear()} النجاح للتدريب والاستشارات</span>
      </footer>

      {/* Login & Portals Chooser Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-4 sm:p-6 space-y-4 relative">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 left-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تسجيل الدخول والبوابات الذكية
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر بوابتك المخصصة أو سجل كزائر للتفاعل
              </p>
            </div>

            {/* Quick Visitor Sign-in */}
            <form onSubmit={handleVisitorEnter} className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-slate-850 border border-amber-200/80 dark:border-amber-500/30 space-y-2.5">
              <span className="text-xs font-black text-amber-800 dark:text-amber-300 block">
                👋 دخول فوري كزائر (مجاني)
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="اسمك الكريم"
                  value={visitorName}
                  onChange={e => setVisitorName(e.target.value)}
                  className="w-full py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                />
                <input
                  type="tel"
                  placeholder="رقم الهاتف (اختياري)"
                  value={visitorPhone}
                  onChange={e => setVisitorPhone(e.target.value)}
                  className="w-full py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all shadow-xs cursor-pointer"
              >
                دخول للتفاعل والتعليق
              </button>
            </form>

            {/* Direct Portal Buttons */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowLoginModal(false);
                  onNavigate('student_portal');
                }}
                className="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-amber-500" />
                  <span>بوابة المتدرب (الطلاب)</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLoginModal(false);
                  onNavigate('parent_portal');
                }}
                className="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-500" />
                  <span>بوابة ولي الأمر (متابعة الأبناء)</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLoginModal(false);
                  setShowTrainerPasscodeModal(true);
                }}
                className="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-indigo-500" />
                  <span>بوابة المدرب والمحصل (TR / ACC)</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Passcode Gate Modal */}
      {showAdminPasscodeModal && (
        <AdminPasscodeModal
          isOpen={showAdminPasscodeModal}
          onClose={() => setShowAdminPasscodeModal(false)}
          onSuccess={() => {
            setShowAdminPasscodeModal(false);
            setShowSecretLaunchModal(true);
          }}
        />
      )}

      {/* Secret Private Launch Menu (Lab / Kiosk / Admin) — never visible to public visitors */}
      {showSecretLaunchModal && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn" dir="rtl">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-amber-500/40 rounded-3xl shadow-2xl p-6 space-y-4 relative">
            <button
              onClick={() => setShowSecretLaunchModal(false)}
              className="absolute top-4 left-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-2">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                البوابة السرية للمعمل والإدارة
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                اختر وجهتك الخاصة (تفتح عبر 5 نقرات على الشعار أو Ctrl+Shift+L)
              </p>
            </div>

            {!hostInfo.isLiveLabHost && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 text-[11px] text-amber-900 dark:text-amber-200 font-bold leading-relaxed">
                {hostInfo.isVercel
                  ? 'ملاحظة: رابط فيرسل لا يستضيف اتصالات المعمل المباشرة (WebSocket). أزرار المعمل أدناه تفتح لك سيرفر المعمل الحي مباشرة.'
                  : 'ملاحظة: أنت على نسخة التطوير (ais-dev) المعزولة — أزرار المعمل أدناه توصلك لسيرفر المعمل الحي المشترك (ais-pre).'}
              </div>
            )}

            <div className="space-y-2.5">
              {hostInfo.isLiveLabHost ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowSecretLaunchModal(false);
                    onNavigate('interactive_sessions');
                  }}
                  className="w-full p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-between transition-all cursor-pointer shadow-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Monitor className="w-4 h-4" />
                    <span>دخول المعمل (شاشة المعلم والبث الحي)</span>
                  </div>
                  <ArrowRight className="w-4 h-4 rotate-180" />
                </button>
              ) : (
                <a
                  href={getLiveLabServerUrl('interactive_sessions')}
                  className="w-full p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-between transition-all shadow-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Monitor className="w-4 h-4" />
                    <span>دخول المعمل الحي (السيرفر الرئيسي)</span>
                  </div>
                  <ArrowRight className="w-4 h-4 rotate-180" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowSecretLaunchModal(false);
                  if (hostInfo.isLiveLabHost) {
                    onNavigate('kiosk');
                  } else {
                    window.location.href = getPublicKioskUrl();
                  }
                }}
                className="w-full p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-xs flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Laptop className="w-4 h-4 text-indigo-500" />
                  <span>فتح هذا الجهاز كشاشة طالب (Kiosk المعمل)</span>
                </div>
                <ArrowRight className="w-4 h-4 rotate-180 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const url = getPublicKioskUrl();
                  navigator.clipboard?.writeText(url).catch(() => {});
                  showToast('تم نسخ رابط المعمل الحي للطلاب ✅', 'success');
                }}
                className="w-full p-2.5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-amber-500" />
                <span>نسخ رابط دخول الطلاب للمعمل الحي</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSecretLaunchModal(false);
                  onNavigate('login');
                }}
                className="w-full p-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>دخول لوحة الإدارة الكاملة</span>
                </div>
                <ArrowRight className="w-4 h-4 rotate-180" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trainer Passcode Gate Modal */}
      {showTrainerPasscodeModal && (
        <TrainerPasscodeModal
          isOpen={showTrainerPasscodeModal}
          onClose={() => setShowTrainerPasscodeModal(false)}
          onSuccess={() => {
            setShowTrainerPasscodeModal(false);
            onNavigate('trainer_portal');
          }}
        />
      )}

      {/* Platform Guide Modal */}
      {showGuideModal && (
        <PlatformGuideModal
          isOpen={showGuideModal}
          onClose={() => setShowGuideModal(false)}
          initialRole="student"
        />
      )}

      {/* Support / Issue Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-4 sm:p-6 space-y-3 relative">
            <button
              onClick={() => setShowIssueModal(false)}
              className="absolute top-4 left-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-600 flex items-center justify-center font-bold">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  الدعم الفني والمساعدة
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  فريق النجاح في خدمتك دائماً
                </p>
              </div>
            </div>

            {submittedIssueSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-600/50 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <h4 className="text-sm font-black text-emerald-800 dark:text-emerald-200">
                  تم استلام بلاغك بنجاح!
                </h4>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  سيتواصل معك مسؤولو الدعم فوراً لحل المشكلة.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveIssueCloud} className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="اسم الطالب أو ولي الأمر"
                    value={issueName}
                    onChange={e => setIssueName(e.target.value)}
                    className="w-full py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    رقم الهاتف المسجل
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="رقم الموبايل"
                    value={issuePhone}
                    onChange={e => setIssuePhone(e.target.value)}
                    className="w-full py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    نوع المشكلة
                  </label>
                  <select
                    value={issueType}
                    onChange={e => setIssueType(e.target.value)}
                    className="w-full py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  >
                    {issueTypes.map(t => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    تفاصيل إضافية
                  </label>
                  <textarea
                    rows={2}
                    placeholder="اكتب أي ملاحظة لتسريع المساعدة..."
                    value={issueDetails}
                    onChange={e => setIssueDetails(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingIssue}
                  className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-xs cursor-pointer mt-1"
                >
                  {isSubmittingIssue ? 'جاري الإرسال...' : 'إرسال طلب الدعم'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
