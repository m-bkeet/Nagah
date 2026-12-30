import React, { useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  Users,
  Building,
  KeyRound,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Monitor,
  HeartHandshake,
  CheckCircle2,
  Lock,
  Globe,
  HelpCircle,
  Palette
} from 'lucide-react';
import { NagahCircularLogo } from '../../components/brand/NagahLogo';
import { UserRole, BranchId } from '../../types/identity';
import { Tooltip } from '../../components/ui/Tooltip';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { useLanguage } from '../../core/i18n/LanguageContext';
import { ThemeSettingsModal } from '../../components/ThemeSettingsModal';

interface CentralLoginViewProps {
  onLoginAsAdmin: (role: UserRole, branchId: BranchId, credentials?: any) => void;
  onEnterStudentPortal: (studentCode: string) => void;
  onEnterTrainerPortal: (trainerCode: string, password?: string) => void;
  onEnterParentPortal: (parentPhone: string, studentCode: string) => void;
  onOpenGuide: () => void;
  onEnterKioskMode?: () => void;
}

export const CentralLoginView: React.FC<CentralLoginViewProps> = ({
  onLoginAsAdmin,
  onEnterStudentPortal,
  onEnterTrainerPortal,
  onEnterParentPortal,
  onOpenGuide,
  onEnterKioskMode,
}) => {
  const { t, isRTL, dir } = useLanguage();
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [selectedAdminRole, setSelectedAdminRole] = useState<UserRole>('SUPER_ADMIN');
  const [selectedBranch, setSelectedBranch] = useState<BranchId>('BRANCH_NAGAH');
  const [adminUsername, setAdminUsername] = useState(() => localStorage.getItem('nagah_last_username') || 'nagah');
  const [password, setPassword] = useState('');

  // Input states for external portals
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [trainerCodeInput, setTrainerCodeInput] = useState('');
  const [trainerPasswordInput, setTrainerPasswordInput] = useState('');
  const [parentPhoneInput, setParentPhoneInput] = useState('');
  const [parentStudentCodeInput, setParentStudentCodeInput] = useState('');

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLoginAsAdmin(selectedAdminRole, selectedBranch, { username: adminUsername, password });
  };

  const roles = [
    { id: 'SUPER_ADMIN', label: t('role.super_admin', 'المدير العام (Super Admin)') },
    { id: 'BRANCH_MANAGER', label: t('role.branch_manager', 'مدير الفرع') },
    { id: 'ACCOUNTANT', label: t('role.accountant', 'المحاسب المالي') },
    { id: 'LAB_OPERATOR', label: t('role.lab_operator', 'مشرف المعامل') },
  ];

  return (
    <div
      className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6 text-slate-800 font-sans"
      dir={dir}
    >
      {/* Top Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2.5 border-b border-slate-200/90">
        <div className="flex items-center gap-3">
          <NagahCircularLogo size={42} withShadow={false} />
          <div>
            <div className="font-black text-base sm:text-lg text-slate-900 leading-none tracking-tight">
              Nagah
            </div>
            <div className="text-[11px] text-indigo-700 font-bold mt-0.5">
              {t('brand.subtitle', 'النجاح للتدريب والاستشارات')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Theme Selector Button */}
          <Tooltip content={t('action.theme', 'نظام الألوان والمظهر')}>
            <button
              onClick={() => setIsThemeOpen(true)}
              className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
            >
              <Palette size={14} className="text-indigo-600" />
              <span className="hidden sm:inline">{isRTL ? 'المظهر' : 'Theme'}</span>
            </button>
          </Tooltip>

          {/* Prominent Language Switcher */}
          <LanguageToggle variant="compact" />

          <Tooltip content={t('action.guide', 'دليل منصة Nagah')}>
            <button
              onClick={onOpenGuide}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <HelpCircle size={15} className="text-indigo-600" />
              <span className="hidden sm:inline">{t('action.guide', 'دليل المنصة')}</span>
            </button>
          </Tooltip>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/80 text-indigo-800 font-bold">
            {t('brand.demo_mode', 'Secure Production')}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl w-full mx-auto my-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left / Primary: Admin Management Login (6 cols) */}
        <div className="md:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-indigo-700">
              <ShieldCheck size={20} />
              <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
                {t('login.admin_title', 'تسجيل دخول الإدارة المركزية')}
              </h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {t('login.admin_desc', 'لوحة التحكم والإشراف العام على فروع النجاح، الجداول، المعامل، والماليات')}
            </p>
          </div>

          <form onSubmit={handleAdminSubmit} className="space-y-4">
            {/* Role Picker */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {t('login.role_label', 'الدور الإداري المصرح به')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedAdminRole(r.id as UserRole)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isRTL ? 'text-right' : 'text-left'
                    } ${
                      selectedAdminRole === r.id
                        ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900 font-bold shadow-2xs ring-1 ring-indigo-500/20'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Branch Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {t('login.branch_label', 'فرع العمل المخصص')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'BRANCH_NAGAH', label: t('branch.nagah', 'فرع النجاح الرئيسي') },
                  { id: 'BRANCH_BADR', label: t('branch.badr', 'فرع مدينة بدر') },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBranch(b.id as BranchId)}
                    className={`p-2 rounded-xl border text-xs text-center font-semibold transition-all cursor-pointer ${
                      selectedBranch === b.id
                        ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900 font-bold'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Admin Username */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                {t('login.username_label', 'اسم المستخدم الإداري / البريد')}
              </label>
              <input
                type="text"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-hidden font-mono"
                placeholder="nagah"
                required
              />
            </div>

            {/* Passcode / Password */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                {t('login.password_label', 'كلمة المرور الإدارية السرية')}
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-hidden tracking-widest text-center font-bold"
                  placeholder="أدخل كلمة المرور الحصرية"
                  required
                />
                <KeyRound size={15} className={`absolute top-3 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t('login.submit_admin', 'الدخول للوحة الإدارة')}</span>
              {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
            </button>
          </form>
        </div>

        {/* Right: External Portals Gate (6 cols) */}
        <div className="md:col-span-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-extrabold text-sm text-slate-900">
              {t('login.external_portals', 'بوابات المستخدمين المستقلة')}
            </h3>
            <p className="text-xs text-slate-500">
              {t('login.external_desc', 'تسجيل الدخول الآمن للمتدربين، المدربين، وأولياء الأمور')}
            </p>
          </div>

          {/* Student Portal Card & Form */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700">
                <GraduationCap size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-xs text-slate-900">
                    {t('login.student_portal', 'بوابة المتدرب الذكية')}
                  </h4>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                    STUDENT_CODE
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">الوصول عبر كود المتدرب الحصري</p>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="أدخل كود المتدرب (مثال: A001)"
                value={studentCodeInput}
                onChange={(e) => setStudentCodeInput(e.target.value)}
                className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-hidden font-mono"
              />
              <button
                type="button"
                onClick={() => onEnterStudentPortal(studentCodeInput)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                دخول
              </button>
            </div>
          </div>

          {/* Trainer Portal Card & Form */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700">
                <Monitor size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-xs text-slate-900">
                    {t('login.trainer_portal', 'بوابة المدرب وقاعة الحصة')}
                  </h4>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-teal-50 text-teal-700 font-bold border border-teal-200">
                    TRAINER_AUTH
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">كود المدرب أو البريد الإلكتروني مع كلمة المرور</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="كود المدرب أو البريد"
                value={trainerCodeInput}
                onChange={(e) => setTrainerCodeInput(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-500 outline-hidden"
              />
              <input
                type="password"
                placeholder="كلمة المرور"
                value={trainerPasswordInput}
                onChange={(e) => setTrainerPasswordInput(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-500 outline-hidden"
              />
            </div>
            <button
              type="button"
              onClick={() => onEnterTrainerPortal(trainerCodeInput, trainerPasswordInput)}
              className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              دخول بوابة المدرب
            </button>
          </div>

          {/* Parent Portal Card & Form */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
                <HeartHandshake size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-xs text-slate-900">
                    {t('login.parent_portal', 'بوابة الأسرة وولي الأمر')}
                  </h4>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 font-bold border border-amber-200">
                    PARENT_AUTH
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">رقم هاتف ولي الأمر + كود الطالب</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="هاتف ولي الأمر (Phone)"
                value={parentPhoneInput}
                onChange={(e) => setParentPhoneInput(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 outline-hidden font-mono"
              />
              <input
                type="text"
                placeholder="كود الطالب (Student Code)"
                value={parentStudentCodeInput}
                onChange={(e) => setParentStudentCodeInput(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 outline-hidden font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => onEnterParentPortal(parentPhoneInput, parentStudentCodeInput)}
              className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              دخول بوابة الأسرة
            </button>
          </div>

          {/* Kiosk Mode Card */}
          {onEnterKioskMode && (
            <div
              onClick={onEnterKioskMode}
              className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-400 p-3 shadow-2xs hover:shadow-xs transition-all cursor-pointer group flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                  <Monitor size={16} />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-slate-900">نظام الحضور الإلكتروني (Kiosk)</h4>
                  <p className="text-[11px] text-slate-500">القراءة السريعة للكروت الباركود والبصمة</p>
                </div>
              </div>
              <span className="text-xs text-blue-600 font-bold">→</span>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto py-3 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <div>
          {t('brand.copyright', 'جميع الحقوق محفوظة © النجاح للتدريب والاستشارات (Nagah)')}
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span>{t('branch.nagah', 'فرع النجاح الرئيسي')}</span>
          <span>•</span>
          <span>{t('branch.badr', 'فرع مدينة بدر')}</span>
          <span>•</span>
          <span className="text-indigo-600 font-semibold font-mono">v2.5 Production Security Gate</span>
        </div>
      </footer>

      <ThemeSettingsModal
        isOpen={isThemeOpen}
        onClose={() => setIsThemeOpen(false)}
      />
    </div>
  );
};
