import React, { useEffect, useRef, useState, Suspense, lazy } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  clearExplicitOwnerSignOut,
  getSavedOwnerUsername,
  isTrustedOwnerDeviceSync,
  purgeLegacyUntrustedOwnerFlags,
  verifyTrustedOwnerDeviceLive
} from '../utils/trustedOwnerDevice';
import { useTheme } from '../context/ThemeContext';
import { useCenter } from '../context/CenterContext';
import { 
  Shield, 
  Lock, 
  User, 
  ArrowRight, 
  BookOpen, 
  Sparkles,
  Eye,
  EyeOff,
  Briefcase,
  GraduationCap,
  Users,
  Download,
  Building2,
  RefreshCw
} from 'lucide-react';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { AdminPasscodeModal } from '../components/AdminPasscodeModal';

const PlatformGuideModal = lazy(() =>
  import('../components/PlatformGuideModal').then((m) => ({ default: m.PlatformGuideModal }))
);
const AppDownloadPopupModal = lazy(() =>
  import('../components/AppDownloadPopupModal').then((m) => ({ default: m.AppDownloadPopupModal }))
);

export const LoginView: React.FC<{ appRole?: string }> = ({ appRole }) => {
  const { login, alwaysRequireLogin, setAlwaysRequireLogin } = useAuth();
  const { isDark } = useTheme();
  const { settings } = useCenter();
  
  const effectiveLogo = settings?.logoUrl || localStorage.getItem('nagah_custom_logo') || '/icon-512.png';
  const effectiveCenterName = settings?.centerName || 'مركز النجاح للتدريب والاستشارات';
  const effectiveSubtitle =
    appRole === 'tr' || appRole === 'accountant' || appRole === 'teacher'
      ? 'نجاح TR — بوابة المدرب والمحاسب الموحدة'
      : appRole === 'admin' || appRole === 'nagah'
      ? 'تطبيق الإدارة (نجاح) — منظومة التشغيل والتحكم الكاملة'
      : settings?.centerSubtitle || 'نظام الإدارة والتشغيل السحابي المتكامل';
  
  const isDeviceUnlocked = () =>
    sessionStorage.getItem('nagah_admin_passcode_unlocked') === 'true' ||
    isTrustedOwnerDeviceSync();

  const [isTrustedOwnerDevice, setIsTrustedOwnerDevice] = useState<boolean>(() => isTrustedOwnerDeviceSync());
  const [isPasscodeUnlocked, setIsPasscodeUnlocked] = useState(isDeviceUnlocked);
  const [showPasscodeModal, setShowPasscodeModal] = useState(() => !isDeviceUnlocked());

  // Admin form state — prefilled ONLY on verified Trusted Owner Devices (zero saved owner username on lab/trainer/external devices)
  const [username, setUsername] = useState<string>(() => (isTrustedOwnerDeviceSync() ? getSavedOwnerUsername() : ''));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [enrollOwnerDevice, setEnrollOwnerDevice] = useState<boolean>(() => isTrustedOwnerDeviceSync());
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    purgeLegacyUntrustedOwnerFlags();
    let mounted = true;
    verifyTrustedOwnerDeviceLive()
      .then((trust) => {
        if (!mounted) return;
        setIsTrustedOwnerDevice(trust.isTrustedOwnerDevice);
        if (trust.isTrustedOwnerDevice) {
          setIsPasscodeUnlocked(true);
          setShowPasscodeModal(false);
          setEnrollOwnerDevice(true);
          if (trust.savedOwnerUsername) {
            setUsername((prev) => prev || trust.savedOwnerUsername);
          }
          setTimeout(() => {
            passwordInputRef.current?.focus();
          }, 60);
        } else {
          // Fingerprint recovery path: if hardware changed or cache cleared, owner unlocks via 5-tap + passcode
          // and checking `enrollOwnerDevice` re-binds the updated hardware fingerprint upon `super_admin` sign-in!
          setEnrollOwnerDevice(false);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showDesktopDownloadModal, setShowDesktopDownloadModal] = useState(false);
  const adminLogoTapTimesRef = useRef<number[]>([]);

  const handleAdminLogoSecretTap = () => {
    // Only allow Admin Desktop Download trigger AFTER passcode unlock so visitors never see admin download pre-auth
    if (!isPasscodeUnlocked) return;
    const threshold = Math.max(3, Math.min(15, Number(settings?.desktopDownloadTapCount || settings?.labSetupTapCount || 5)));
    const now = Date.now();
    const recent = [...adminLogoTapTimesRef.current.filter((t) => now - t <= 3500), now];
    adminLogoTapTimesRef.current = recent;
    if (recent.length >= threshold) {
      adminLogoTapTimesRef.current = [];
      setShowDesktopDownloadModal(true);
    }
  };

  // Admin login handler
  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('يرجى إدخال اسم المستخدم أو كود الحساب');
      return;
    }
    if (!password.trim()) {
      setError('يرجى إدخال كلمة المرور');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      clearExplicitOwnerSignOut();
      const res = await login(username.trim(), password, rememberMe, enrollOwnerDevice);
      if (!res.success) {
        setError(res.message || 'بيانات الدخول غير صحيحة، يرجى التحقق وإعادة المحاولة');
      }
    } catch (err: any) {
      setError(err.message || 'فشل الاتصال بالنظام، يرجى التحقق من الاتصال بالإنترنت');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen w-full flex items-center justify-center p-3 sm:p-5 lg:p-6 bg-gradient-to-br from-white via-amber-50/45 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 text-slate-900 dark:text-slate-100 transition-colors duration-300 overflow-y-auto"
      dir="rtl"
    >
      {/* Top Theme Switcher Button */}
      <div className="fixed top-3 left-3 z-30 flex items-center gap-2">
        <ThemeQuickSwitcher />
      </div>

      {/* Main Responsive Wide Frame */}
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border-2 border-amber-300/80 dark:border-amber-500/40 rounded-3xl shadow-2xl shadow-amber-900/10 dark:shadow-black/50 overflow-hidden flex flex-col lg:flex-row my-auto animate-fadeIn">
        
        {/* Right Panel: Brand & Info */}
        <div className="lg:w-5/12 bg-gradient-to-br from-amber-50 via-amber-100/30 to-white dark:from-slate-900 dark:via-slate-850 dark:to-slate-950 p-6 sm:p-8 border-b lg:border-b-0 lg:border-l border-amber-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            {/* Logo with 3D Golden Metallic Ring */}
            <div className="flex flex-col items-center text-center gap-3 mb-6">
              <div
                onClick={handleAdminLogoSecretTap}
                className="w-28 h-28 rounded-full bg-white dark:bg-slate-800 border-4 border-amber-400 p-1.5 shadow-xl shadow-amber-500/25 shrink-0 flex items-center justify-center overflow-hidden relative select-none"
              >
                <img 
                  src={effectiveLogo} 
                  alt={effectiveCenterName} 
                  className="w-full h-full object-contain rounded-full pointer-events-none"
                  onError={(e) => {
                    (e.target as HTMLElement).setAttribute('src', '/icon-512.png');
                  }}
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  {effectiveCenterName}
                </h1>
                <p className="text-xs text-amber-800 dark:text-amber-300 font-bold flex items-center justify-center gap-1 mt-1">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{effectiveSubtitle}</span>
                </p>
              </div>
            </div>

            {/* Info Badge */}
            <div className="p-4 bg-white/90 dark:bg-slate-800/80 rounded-2xl border border-amber-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed shadow-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {appRole === 'accountant'
                    ? 'بوابة المحاسب المالي المعزولة'
                    : appRole === 'teacher'
                    ? 'بوابة المدرب المعتمدة'
                    : 'منظومة الإدارة والتدريب المعتمدة'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {appRole === 'accountant'
                  ? 'واجهة مالية معزولة مخصصة لحساب المحاسب فقط لإدارة الإيصالات والخزنة والمصروفات والتقارير المالية.'
                  : 'بوابة مخصصة للإدارة العامة، رؤساء الأقسام، والمحاضرين لإدارة الجداول والحصص والتقارير الأكاديمية والمالية.'}
              </p>
            </div>
          </div>

          {/* Student & Parent Link + Admin Guide Footer (Guide shown only after Admin Passcode unlock) */}
          <div className="pt-4 mt-4 border-t border-amber-200 dark:border-slate-800 space-y-2">
            {isPasscodeUnlocked && (
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="w-full py-2.5 px-3.5 rounded-xl bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-500/40 text-amber-950 dark:text-amber-200 font-black text-xs flex items-center justify-between transition-all shadow-xs cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                  <span>كتالوج المنصة وأدلة التشغيل PDF</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 text-amber-700 dark:text-amber-300" />
              </button>
            )}
            <a
              href="/?view=student_portal"
              className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-amber-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-amber-300 dark:border-amber-500/30 text-amber-900 hover:text-amber-950 dark:text-amber-300 dark:hover:text-amber-200 font-bold text-xs flex items-center justify-between transition-all shadow-xs"
            >
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>بوابة الطلاب وأولياء الأمور 👨‍👩‍👧‍👦</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 rotate-180 text-amber-600 dark:text-amber-400" />
            </a>
          </div>
        </div>

        {/* Left Panel: Platform Admin Login Form */}
        <div className="lg:w-7/12 p-6 sm:p-8 flex flex-col justify-between bg-white dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-3 p-3.5 bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl mb-5">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-sm shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">دخول لوحة تحكم المنصة والإدارة</h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">مخصص للإدارة العليا، شؤون الطلاب، والحسابات المالية</p>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-2xl flex items-center gap-2 animate-in fade-in">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <p className="font-semibold">{error}</p>
              </div>
            )}

            {/* ADMIN PASSCODE LOCK OR LOGIN FORM */}
            {!isPasscodeUnlocked ? (
              <div className="p-6 rounded-3xl bg-amber-50/70 dark:bg-slate-850/90 border-2 border-amber-200 dark:border-amber-500/30 text-center space-y-4 my-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black text-base text-slate-900 dark:text-white">بوابة الإدارة محمية برقم سري 🔐</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                    يرجى إدخال الرقم السري الخاص بلوحة تحكم المنصة والإدارة أولاً للمتابعة إلى بيانات الأدمن.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPasscodeModal(true)}
                    className="flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 cursor-pointer"
                  >
                    إدخال رمز دخول الإدارة 🔓
                  </button>
                  <a
                    href="/"
                    className="py-3 px-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    العودة للواجهة الرئيسية
                  </a>
                </div>
              </div>
            ) : (
              <form name="nagah_owner_login" action="/login" method="post" onSubmit={handleAdminSubmit} className="space-y-4">
                {isTrustedOwnerDevice && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    <span>✅ جهاز مالك موثوق — تم تخطي الممر السري وتعبئة الحساب تلقائياً</span>
                  </div>
                )}
                <div>
                  <label htmlFor="nagah-login-username" className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 text-xs">
                    اسم المستخدم أو كود الحساب
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                    <input
                      id="nagah-login-username"
                      name="username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-xl pr-10 pl-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-amber-500/15 transition-all font-mono shadow-xs"
                      placeholder="أدخل اسم المستخدم أو كود الحساب..."
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="nagah-login-password" className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 text-xs">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                    <input
                      ref={passwordInputRef}
                      id="nagah-login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-xl pr-10 pl-10 py-2.5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs sm:text-sm font-semibold font-mono focus:outline-none focus:ring-4 focus:ring-amber-500/15 transition-all shadow-xs"
                      placeholder="أدخل كلمة المرور..."
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-0.5 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                      />
                      <span className="text-[11px] text-slate-700 dark:text-slate-300 font-bold">
                        تذكر الجلسة على هذا الجهاز
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setAlwaysRequireLogin(!alwaysRequireLogin)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors ${
                        alwaysRequireLogin
                          ? 'text-amber-800 bg-amber-100'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {alwaysRequireLogin ? '🔒 قفل أمني مفعل' : '🔓 قفل أمني عادي'}
                    </button>
                  </div>

                  {!isTrustedOwnerDevice && (
                    <label className="flex items-center gap-2 cursor-pointer select-none bg-amber-50/70 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-xl border border-amber-200/80 dark:border-slate-700">
                      <input
                        type="checkbox"
                        checked={enrollOwnerDevice}
                        onChange={(e) => setEnrollOwnerDevice(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-amber-500 focus:ring-amber-500 border-slate-300"
                      />
                      <span className="text-[10.5px] text-slate-700 dark:text-slate-300 font-bold">
                        اعتماد / استعادة بصمة هذا الجهاز كجهاز مالك موثوق (دخول مباشر بدون الممر السري)
                      </span>
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm sm:text-base shadow-lg shadow-amber-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2 border border-amber-300"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                      <span>جاري التحقق والدخول...</span>
                    </>
                  ) : (
                    <>
                      <span>دخول لوحة تحكم المنصة 🏢</span>
                      <ArrowRight className="w-4 h-4 rotate-180" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          <div className="pt-4 text-center text-[10px] text-slate-500 border-t border-slate-100 mt-4">
            <span>مركز النجاح للتدريب والاستشارات — المنظومة الشاملة المعتمدة</span>
          </div>

        </div>

      </div>

      {/* Admin Passcode Gate Modal */}
      <AdminPasscodeModal
        isOpen={showPasscodeModal && !isPasscodeUnlocked}
        onClose={() => {
          setShowPasscodeModal(false);
          window.location.href = '/?view=student_portal';
        }}
        onSuccess={() => {
          setIsPasscodeUnlocked(true);
          setShowPasscodeModal(false);
        }}
      />

      {showGuideModal && isPasscodeUnlocked && (
        <Suspense fallback={null}>
          <PlatformGuideModal
            isOpen={showGuideModal && isPasscodeUnlocked}
            onClose={() => setShowGuideModal(false)}
            initialRole="catalog"
            allowedRoles={['catalog', 'trainer', 'collector', 'parent', 'student']}
            liveSnapshot={{
              centerName: settings?.centerName,
              centerSubtitle: settings?.centerSubtitle,
              phone: settings?.phone,
              vodafoneCash: settings?.vodafoneCash,
              instapay: settings?.instapay,
              logoUrl: settings?.logoUrl
            }}
          />
        </Suspense>
      )}

      {showDesktopDownloadModal && isPasscodeUnlocked && (
        <Suspense fallback={null}>
          <AppDownloadPopupModal
            isOpen={showDesktopDownloadModal && isPasscodeUnlocked}
            onClose={() => setShowDesktopDownloadModal(false)}
            appKey="nagah"
          />
        </Suspense>
      )}
    </div>
  );
};
