import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  GraduationCap, 
  Headphones, 
  Monitor, 
  Menu, 
  X, 
  Landmark, 
  FileSpreadsheet, 
  Bot, 
  MessageSquare, 
  Sparkles, 
  BookOpen, 
  Calendar, 
  Users, 
  Award,
  Flame,
  Globe,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
  Building2,
  CheckCircle2,
  Share2,
  ShieldAlert,
  Moon,
  Download
} from 'lucide-react';
import { useLanguage } from '../../core/i18n/LanguageContext';
import { NagahCircularLogo } from '../../components/brand/NagahLogo';

interface MobileNavProps {
  activeModuleId: string;
  onSelectModule: (id: string) => void;
  onOpenNotifications?: () => void;
  onOpenCommandPalette?: () => void;
  onLogout?: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeModuleId,
  onSelectModule,
  onOpenNotifications,
  onOpenCommandPalette,
  onLogout,
}) => {
  const { isRTL, dir, toggleLanguage, language } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>('shortcuts');

  const primaryTabs = [
    { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'students', label: 'الطلاب', icon: GraduationCap, badge: '45' },
    { id: 'community', label: 'المجتمع', icon: Users },
    { id: 'language-lab', label: 'المعمل', icon: Headphones },
    { id: 'gamification', label: 'المسابقات', icon: Flame },
  ];

  const shortcuts = [
    { id: 'students', label: 'إدارة الطلاب (45)', sub: 'سجلات وبطاقات ذكية', icon: GraduationCap, color: 'from-amber-500 to-amber-600', iconBg: 'bg-amber-500/20 text-amber-400' },
    { id: 'attendance', label: 'حضور وغياب اليوم', sub: 'باركود ومسح بالكاميرا', icon: CheckCircle2, color: 'from-emerald-500 to-teal-600', iconBg: 'bg-emerald-500/20 text-emerald-400' },
    { id: 'language-lab', label: 'معمل اللغات والبث', sub: 'بث صوتي وفصول ذكية', icon: Headphones, color: 'from-blue-500 to-indigo-600', iconBg: 'bg-blue-500/20 text-blue-400' },
    { id: 'finance-vault', label: 'الخزينة والمالية', sub: 'متابعة الرسوم والتحصيل', icon: Landmark, color: 'from-emerald-600 to-green-700', iconBg: 'bg-emerald-500/20 text-emerald-400' },
    { id: 'schedules', label: 'جدول المحاضرات', sub: 'المواعيد والقاعات', icon: Calendar, color: 'from-indigo-500 to-purple-600', iconBg: 'bg-indigo-500/20 text-indigo-400' },
    { id: 'courses', label: 'الدورات والمسارات', sub: 'ICT, Python, Robotics', icon: BookOpen, color: 'from-cyan-500 to-blue-600', iconBg: 'bg-cyan-500/20 text-cyan-400' },
    { id: 'gamification', label: 'الأبطال والمسابقات', sub: 'عجلة الحظ ورصيد النجوم', icon: Flame, color: 'from-rose-500 to-orange-600', iconBg: 'bg-rose-500/20 text-rose-400' },
    { id: 'devices', label: 'رادار الأجهزة والشبكة', sub: 'مراقبة شاشات المعمل', icon: Monitor, color: 'from-sky-500 to-blue-600', iconBg: 'bg-sky-500/20 text-sky-400' },
    { id: 'ai-center', label: 'المساعد الذكي (AI)', sub: 'توليد أنشطة وتقييمات', icon: Bot, color: 'from-purple-500 to-pink-600', iconBg: 'bg-purple-500/20 text-purple-400' },
    { id: 'live-studio', label: 'الاستوديو التفاعلي', sub: 'بث مباشر وتسجيل', icon: Sparkles, color: 'from-amber-600 to-yellow-600', iconBg: 'bg-amber-500/20 text-amber-400' },
    { id: 'report-factory', label: 'مصنع التقارير', sub: 'تصدير PDF و Excel', icon: FileSpreadsheet, color: 'from-teal-500 to-emerald-600', iconBg: 'bg-teal-500/20 text-teal-400' },
    { id: 'certificates', label: 'بنك الشهادات', sub: 'طباعة شهادات التخرج', icon: Award, color: 'from-amber-400 to-amber-600', iconBg: 'bg-amber-500/20 text-amber-400' },
  ];

  return (
    <>
      {/* ========================================================================= */}
      {/* FACEBOOK STYLE "MENU / القائمة" FULL BOTTOM SHEET DRAWER */}
      {/* ========================================================================= */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end" dir={dir}>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMenuOpen(false)}
          />
          <div className="relative bg-[#0f172a]/80 backdrop-blur-xl rounded-t-3xl border-t border-slate-700/80 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto z-10 animate-in slide-in-from-bottom duration-300 pb-8">
            
            {/* Top Handle & Title Bar */}
            <div className="sticky top-0 bg-[#0f172a]/80 backdrop-blur-xl/95 backdrop-blur-md px-5 pt-3 pb-3 border-b border-slate-800 flex items-center justify-between z-20">
              <div className="flex items-center gap-2">
                <NagahCircularLogo size={32} />
                <h3 className="font-black text-base text-slate-100">
                  القائمة (Facebook Menu)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleLanguage}
                  className="px-2.5 py-1 rounded-xl border border-slate-700 bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-amber-400" />
                  <span>{language === 'ar' ? 'English' : 'العربية'}</span>
                </button>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-4 space-y-4">
              {/* Profile Card Header (Facebook Profile banner) */}
              <div className="p-3.5 bg-slate-900/90 rounded-2xl border border-slate-800 flex items-center justify-between shadow-md">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-lg shadow-sm">
                      1
                    </div>
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#0f172a] rounded-full" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-100 flex items-center gap-1.5">
                      المدير العام (Super Admin)
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                    </h4>
                    <p className="text-xs text-amber-400/90 font-bold">
                      أكاديمية النجاح للتدريب والاستشارات
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300">
                  <Building2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>الفرعان نشطان</span>
                </div>
              </div>

              {/* All Shortcuts Grid (Facebook 2-column Grid) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-black text-slate-300">
                    كل الاختصارات والأقسام (Shortcuts)
                  </span>
                  <span className="text-[11px] text-amber-400 font-bold">
                    {shortcuts.length} قسم نشط
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {shortcuts.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeModuleId === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onSelectModule(item.id);
                          setIsMenuOpen(false);
                        }}
                        className={`p-3 rounded-2xl border text-right flex flex-col justify-between h-28 transition-all cursor-pointer relative overflow-hidden shadow-xs active:scale-95 ${
                          isActive
                            ? 'bg-indigo-950/80 text-white border-indigo-500 shadow-indigo-950/50'
                            : 'bg-slate-900/90 text-slate-200 border-slate-800 hover:bg-slate-800/90'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className={`p-2 rounded-xl ${item.iconBg} shrink-0`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-indigo-400 shadow-xs" />
                          )}
                        </div>

                        <div>
                          <span className="text-xs font-black block leading-snug">
                            {item.label}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium block truncate mt-0.5">
                            {item.sub}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Settings, Help & Logout (Facebook Style Lists) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                {/* Help & Support */}
                <button
                  onClick={() => {
                    alert('الدعم الفني المباشر لمركز النجاح: 01022773941');
                  }}
                  className="w-full p-3 bg-slate-900/80 hover:bg-slate-800 rounded-2xl border border-slate-800/80 flex items-center justify-between text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <span>المساعدة والدعم الفني المباشر</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-500 -rotate-90" />
                </button>

                {/* Install App */}
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    window.dispatchEvent(new CustomEvent('OPEN_INSTALL_MODAL'));
                  }}
                  className="w-full p-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-2xl flex items-center justify-between text-xs font-black text-amber-300 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-500 text-slate-950">
                      <Download className="w-4 h-4" />
                    </div>
                    <span>تثبيت التطبيق على جهازك (كمبيوتر/موبايل)</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-amber-400 -rotate-90" />
                </button>

                {/* Settings & Privacy */}
                <button
                  onClick={() => {
                    onSelectModule('settings');
                    setIsMenuOpen(false);
                  }}
                  className="w-full p-3 bg-slate-900/80 hover:bg-slate-800 rounded-2xl border border-slate-800/80 flex items-center justify-between text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                      <Settings className="w-4 h-4" />
                    </div>
                    <span>إعدادات النظام والخصوصية</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-500 -rotate-90" />
                </button>

                {/* Log Out */}
                {onLogout && (
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full p-3 bg-rose-950/30 hover:bg-rose-950/60 rounded-2xl border border-rose-800/40 flex items-center justify-between text-xs font-bold text-rose-400 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                        <LogOut className="w-4 h-4" />
                      </div>
                      <span>تسجيل الخروج من المنظومة</span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PERSISTENT TRANSLUCENT GLASS BOTTOM TAB BAR */}
      {/* ========================================================================= */}
      <nav 
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1b2434]/80 backdrop-blur-xl border-t border-[#364761]/70 px-1 py-1 flex items-center justify-around shadow-2xl select-none" 
        dir={dir}
      >
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeModuleId === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectModule(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer relative ${
                isActive
                  ? 'text-amber-400 font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-4 h-4 transition-transform ${isActive ? 'scale-110 stroke-[2.5]' : ''}`} />
                {tab.badge && (
                  <span className="absolute -top-1.5 -right-2 px-1 py-0.2 bg-amber-500 text-slate-950 rounded-full text-[8px] font-black leading-none">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[9px] mt-0.5 font-bold truncate max-w-full">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute -bottom-1 w-6 h-0.5 bg-amber-400 rounded-full" />
              )}
            </button>
          );
        })}

        {/* Facebook Menu (القائمة) Tab */}
        <button
          onClick={() => setIsMenuOpen(true)}
          className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer relative ${
            isMenuOpen
              ? 'text-blue-400 font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Menu className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-blue-500 rounded-full" />
          </div>
          <span className="text-[9px] mt-0.5 font-bold">
            القائمة
          </span>
          {isMenuOpen && (
            <span className="absolute -bottom-1 w-6 h-0.5 bg-blue-400 rounded-full" />
          )}
        </button>
      </nav>
    </>
  );
};
