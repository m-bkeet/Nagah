import React, { useEffect, useState } from 'react';
import { normalizeSecretDigits } from '../utils/normalizeDigits';
import {
  clearExplicitOwnerSignOut,
  isTrustedOwnerDeviceSync,
  verifyTrustedOwnerDeviceLive
} from '../utils/trustedOwnerDevice';
import { 
  GraduationCap, 
  Users, 
  HelpCircle, 
  ArrowRight, 
  X, 
  CheckCircle2, 
  Share2,
  Laptop,
  LogIn,
  Search
} from 'lucide-react';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { LogoUpdateProgressRing } from '../components/LogoUpdateProgressRing';
import { useCenter } from '../context/CenterContext';
import { AdminPasscodeModal } from '../components/AdminPasscodeModal';
import { TrainerPasscodeModal } from '../components/TrainerPasscodeModal';
import { PlatformGuideModal } from '../components/PlatformGuideModal';
import { PublicExcellenceWall } from '../components/PublicExcellenceWall';
import { MobileShortcutPromptModal } from '../components/MobileShortcutPromptModal';
import { PwaInstallPrompt } from '../components/PwaInstallPrompt';
import nagahBookHeroImg from '../assets/images/nagah_book_hero_1798090903614.jpg';

interface PublicHomeViewProps {
  onNavigate: (view: string) => void;
}

export const PublicHomeView: React.FC<PublicHomeViewProps> = ({ onNavigate }) => {
  const { settings, showToast } = useCenter();

  const [logoTaps, setLogoTaps] = useState<number>(0);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [showAdminPasscodeModal, setShowAdminPasscodeModal] = useState<boolean>(false);
  const [showTrainerPasscodeModal, setShowTrainerPasscodeModal] = useState<boolean>(false);
  const [showSecretGateModal, setShowSecretGateModal] = useState<boolean>(false);
  const [secretPin, setSecretPin] = useState<string>('');
  const [secretPinError, setSecretPinError] = useState<string>('');
  const [isVerifyingSecretPin, setIsVerifyingSecretPin] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [showIssueModal, setShowIssueModal] = useState<boolean>(false);
  const [showMobileShortcutModal, setShowMobileShortcutModal] = useState<boolean>(false);
  const [wallSearchQuery, setWallSearchQuery] = useState<string>('');
  const [isTrustedOwnerDevice, setIsTrustedOwnerDevice] = useState<boolean>(() => isTrustedOwnerDeviceSync());

  useEffect(() => {
    let active = true;
    verifyTrustedOwnerDeviceLive()
      .then((res) => {
        if (!active) return;
        setIsTrustedOwnerDevice(res.isTrustedOwnerDevice);
        if (res.isTrustedOwnerDevice && !res.explicitLoggedOut) {
          onNavigate('login');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [onNavigate]);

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
        title: 'النجاح بوك — النجاح للتدريب والاستشارات',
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

  const openUnifiedSecretGate = () => {
    if (isTrustedOwnerDevice) {
      clearExplicitOwnerSignOut();
      onNavigate('login');
      return;
    }
    setSecretPin('');
    setSecretPinError('');
    setShowSecretGateModal(true);
  };

  const handleSubmitSecretPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeSecretDigits(secretPin);
    if (!cleaned || isVerifyingSecretPin) return;
    setIsVerifyingSecretPin(true);
    setSecretPinError('');
    try {
      const res = await fetch('/api/auth/resolve-secret-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: cleaned })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.verified && data?.target === 'admin') {
        sessionStorage.setItem('nagah_admin_passcode_unlocked', 'true');
        setShowSecretGateModal(false);
        setSecretPin('');
        const tok = sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token');
        const hasSignedAdmin = Boolean(tok && tok.startsWith('nagah_v1.') && tok.split('.').length === 3);
        onNavigate(hasSignedAdmin ? 'dashboard' : 'login');
        return;
      }
      if (res.ok && data?.verified && data?.target === 'trainer_portal') {
        sessionStorage.setItem('nagah_trainer_passcode_unlocked', 'true');
        localStorage.setItem('nagah_trainer_passcode_unlocked', 'true');
        setShowSecretGateModal(false);
        setSecretPin('');
        onNavigate('trainer_portal');
        return;
      }
      if (res.ok && data?.verified && data?.target === 'lab') {
        sessionStorage.setItem('nagah_trainer_passcode_unlocked', 'true');
        localStorage.setItem('nagah_trainer_passcode_unlocked', 'true');
        setShowSecretGateModal(false);
        setSecretPin('');
        onNavigate('kiosk');
        return;
      }
      setSecretPinError(data?.error || 'الرمز غير صحيح');
      setSecretPin('');
    } catch {
      setSecretPinError('تعذر التحقق');
    } finally {
      setIsVerifyingSecretPin(false);
    }
  };

  React.useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('gate') === 'lab' || params.get('gate') === 'admin' || params.get('gate') === 'trainer') {
        openUnifiedSecretGate();
      }
    } catch {}

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key.toLowerCase() === 'l' || e.key.toLowerCase() === 'a')) {
        e.preventDefault();
        openUnifiedSecretGate();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const homeSecretTapsRequired = Math.max(3, Math.min(15, Number(settings?.homeSecretTapCount || 5)));

  const handleOpenTrainerPortal = () => {
    const unlocked =
      sessionStorage.getItem('nagah_trainer_passcode_unlocked') === 'true' ||
      localStorage.getItem('nagah_trainer_passcode_unlocked') === 'true' ||
      Boolean(sessionStorage.getItem('nagah_trainer_portal_token') || localStorage.getItem('nagah_trainer_portal_token'));
    if (unlocked) {
      onNavigate('trainer_portal');
    } else {
      setShowTrainerPasscodeModal(true);
    }
  };

  const handleLogoTap = () => {
    if (showSecretGateModal || showMobileShortcutModal) return;
    if (isTrustedOwnerDevice) {
      clearExplicitOwnerSignOut();
      onNavigate('login');
      return;
    }
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    const next = logoTaps + 1;
    if (next >= homeSecretTapsRequired) {
      setLogoTaps(0);
      openUnifiedSecretGate();
      return;
    }
    setLogoTaps(next);
    const isMobile =
      typeof window !== 'undefined' &&
      (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '') || window.innerWidth < 768);
    if (isMobile && next === 3) {
      tapTimerRef.current = setTimeout(() => {
        setLogoTaps(0);
        setShowMobileShortcutModal(true);
      }, 900);
    } else {
      tapTimerRef.current = setTimeout(() => {
        setLogoTaps(0);
      }, 3500);
    }
  };

  const displayBrandName = String(settings?.centerName || 'النجاح للتدريب والاستشارات')
    .replace(/^مركز\s+/, '')
    .trim() || 'النجاح للتدريب والاستشارات';

  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 h-[100dvh] max-h-[100dvh] w-full text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden transition-colors duration-300 font-sans"
      dir="rtl"
    >
      {/* Full-Page Soft Artistic Celebration Wallpaper (Light + Dark Adaptive) */}
      <div
        aria-hidden="true"
        data-no-autofit="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      >
        <img
          src={nagahBookHeroImg}
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-center opacity-20 dark:opacity-16"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-amber-50/80 via-white/84 to-sky-50/88 dark:from-slate-950/84 dark:via-slate-950/88 dark:to-indigo-950/90" />
      </div>

      {/* 1. FIXED Top Header + Fixed Quick Portals Bar (Never scrolls away) */}
      <header className="shrink-0 bg-white/95 dark:bg-slate-900/95 border-b border-amber-200/70 dark:border-slate-800 px-2.5 sm:px-4 lg:px-6 pt-2 pb-1.5 shadow-xs z-40 safe-top">
        <div className="max-w-[1440px] w-full mx-auto flex flex-col gap-1.5">
          <div className="w-full flex items-center justify-between gap-2 sm:gap-4">
            {/* Far Right (RTL Start): Logo + Brand Name + Nagah Book (keeps 5-tap hidden gate + live silent update ring) */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
              <LogoUpdateProgressRing size={42} strokeWidth={2.5}>
                <div
                  onClick={handleLogoTap}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white p-0.5 border-2 shadow-xs flex items-center justify-center shrink-0 cursor-pointer select-none active:scale-95 transition-all overflow-hidden ${
                    logoTaps > 0
                      ? 'border-amber-500 ring-2 ring-amber-400/50 scale-105'
                      : 'border-amber-400/80'
                  }`}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleLogoTap(); }}
                  aria-label={displayBrandName}
                >
                  <img
                    src="/icon-192.png?v=3"
                    alt={displayBrandName}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
              </LogoUpdateProgressRing>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 truncate leading-tight">
                  {displayBrandName}
                </h1>
                <p className="text-[10px] sm:text-[11px] text-amber-600 dark:text-amber-400 font-extrabold truncate leading-tight">
                  النجاح بوك
                </p>
              </div>
            </div>

            {/* Center (Desktop & Tablet): Share (right) + Global Search Bar (center) + Theme Switcher (left) */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-auto items-center justify-center gap-2 min-w-0">
              <button
                type="button"
                onClick={handleShareApp}
                className="no-3d portal-tab-3d w-9 h-9 rounded-xl bg-gradient-to-b from-emerald-50 to-emerald-100 hover:from-emerald-100 hover:to-emerald-200 dark:from-emerald-500/20 dark:to-emerald-600/25 text-emerald-700 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35 flex items-center justify-center cursor-pointer shrink-0"
                title="مشاركة رابط المنصة"
                aria-label="مشاركة رابط المنصة"
              >
                <Share2 className="w-4 h-4" />
              </button>

              <div className="relative flex-1 min-w-0 max-w-lg">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={wallSearchQuery}
                  onChange={(e) => setWallSearchQuery(e.target.value)}
                  placeholder="ابحث في كل النجاح بوك (منشورات، شهادات، أبطال، تعليقات)..."
                  aria-label="البحث في النجاح بوك"
                  className="w-full h-9 pr-9 pl-8 rounded-xl bg-slate-100/90 hover:bg-slate-100 focus:bg-white dark:bg-slate-800/90 dark:focus:bg-slate-800 border border-slate-200/90 dark:border-slate-700 focus:border-amber-400 dark:focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/25 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400 outline-none transition-all"
                />
                {wallSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setWallSearchQuery('')}
                    aria-label="مسح البحث"
                    className="no-3d absolute left-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="shrink-0">
                <ThemeQuickSwitcher />
              </div>
            </div>

            {/* Far Left (RTL End): Login Button (+ compact Share/Theme on mobile) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex md:hidden items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleShareApp}
                  className="no-3d portal-tab-3d w-8 h-8 rounded-xl bg-gradient-to-b from-emerald-50 to-emerald-100 hover:from-emerald-100 hover:to-emerald-200 dark:from-emerald-500/20 dark:to-emerald-600/25 text-emerald-700 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35 flex items-center justify-center cursor-pointer shrink-0"
                  title="مشاركة رابط المنصة"
                  aria-label="مشاركة رابط المنصة"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
                <ThemeQuickSwitcher />
              </div>

              <PwaInstallPrompt className="hidden sm:flex py-1.5 sm:py-2 px-2.5 sm:px-3" />

              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="no-3d portal-tab-3d py-1.5 sm:py-2 px-3 sm:px-4 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-xs sm:text-[13px] border border-amber-500/70 flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                title="تسجيل الدخول وبوابات الخدمات"
              >
                <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>تسجيل الدخول</span>
              </button>
            </div>
          </div>

          {/* Mobile Search Row (Cleanly aligned full-width below brand row) */}
          <div className="relative md:hidden w-full">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={wallSearchQuery}
              onChange={(e) => setWallSearchQuery(e.target.value)}
              placeholder="ابحث في النجاح بوك (منشورات، شهادات، أبطال)..."
              aria-label="البحث في النجاح بوك"
              className="w-full h-8 pr-9 pl-8 rounded-xl bg-slate-100/95 focus:bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 focus:border-amber-400 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
            />
            {wallSearchQuery && (
              <button
                type="button"
                onClick={() => setWallSearchQuery('')}
                aria-label="مسح البحث"
                className="no-3d absolute left-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. Scrollable Body: Nagah Book scrolls cleanly underneath the fixed top header & portals strip */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar relative z-10 flex flex-col">
        <main className="max-w-[1440px] mx-auto px-2.5 sm:px-4 lg:px-6 py-2.5 sm:py-3.5 flex-1 flex flex-col w-full">
          <PublicExcellenceWall
            fullWidth
            onShowToast={showToast}
            currentUser={null}
            onOpenLoginModal={() => setShowLoginModal(true)}
            externalSearchQuery={wallSearchQuery}
            onClearExternalSearch={() => setWallSearchQuery('')}
          />
        </main>

        {/* 3. Footer: Simple & Clean */}
        <footer className="shrink-0 max-w-[1440px] mx-auto w-full px-4 py-2.5 text-center text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between border-t border-amber-200/60 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setSubmittedIssueSuccess(false);
              setShowIssueModal(true);
            }}
            className="no-3d text-amber-700 dark:text-amber-400 hover:underline font-bold cursor-pointer"
          >
            مساعدة ودعم فني
          </button>
          <span className="font-semibold">© {new Date().getFullYear()} {displayBrandName}</span>
        </footer>
      </div>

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
                  handleOpenTrainerPortal();
                }}
                className="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-indigo-500" />
                  <span>بوابة المدرب والمحاسب (TR / ACC)</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Passcode Gate Modal (Separate from Lab — goes straight to Admin login) */}
      {showAdminPasscodeModal && (
        <AdminPasscodeModal
          isOpen={showAdminPasscodeModal}
          onClose={() => setShowAdminPasscodeModal(false)}
          onSuccess={() => {
            setShowAdminPasscodeModal(false);
            onNavigate('login');
          }}
        />
      )}

      {/* Minimal Silent Dual-PIN Secret Gate (Admin PIN -> login, Lab PIN -> lab directly) */}
      {showSecretGateModal && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-white/60 dark:bg-slate-900/55 backdrop-blur-sm animate-fadeIn"
          dir="rtl"
          onClick={() => setShowSecretGateModal(false)}
        >
          <form
            onSubmit={handleSubmitSecretPin}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 rounded-3xl shadow-2xl shadow-slate-900/15 p-6 space-y-4 relative text-center"
          >
            <button
              type="button"
              onClick={() => setShowSecretGateModal(false)}
              className="absolute top-3 left-3 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-amber-500/40 p-2 mx-auto">
              <img src="/logo.png" alt="" className="w-full h-full object-contain" />
            </div>

            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              رمز التشفير
            </h3>

            {secretPinError && (
              <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold">
                {secretPinError}
              </div>
            )}

            <input
              type="password"
              dir="ltr"
              inputMode="numeric"
              autoFocus
              required
              disabled={isVerifyingSecretPin}
              value={secretPin}
              onChange={(e) => {
                setSecretPin(normalizeSecretDigits(e.target.value));
                setSecretPinError('');
              }}
              placeholder="••••"
              className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-2xl py-3 px-4 text-center text-lg font-mono tracking-widest text-slate-900 dark:text-white outline-none"
            />

            <button
              type="submit"
              disabled={isVerifyingSecretPin}
              className="w-full py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60"
            >
              {isVerifyingSecretPin ? '...' : 'دخول'}
            </button>
          </form>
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-white/60 dark:bg-slate-900/55 backdrop-blur-sm animate-fadeIn"
          onClick={() => setShowIssueModal(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl shadow-slate-900/15 p-4 sm:p-6 space-y-3 relative"
            onClick={(e) => e.stopPropagation()}
          >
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

      <MobileShortcutPromptModal
        isOpen={showMobileShortcutModal}
        onClose={() => setShowMobileShortcutModal(false)}
        title="تثبيت اختصار منصة النجاح على الهاتف"
        subtitle="افتح المنصة مباشرة من الشاشة الرئيسية بلمسة واحدة"
        showConnectionModes={true}
      />

    </div>
  );
};
