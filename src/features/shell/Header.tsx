import React, { useState, useEffect } from 'react';
import { 
  Bell, Calendar as CalendarIcon, CalendarDays, RotateCcw, ChevronRight as ChevronRightIcon, ChevronLeft as ChevronLeftIcon, X, 
  Menu, 
  Search, 
  Sparkles,
  Monitor, 
  Palette,
  RotateCw,
  ChevronDown,
  LogOut,
  Building2,
  Clock,
  Link as LinkIcon,
  Activity,
  MessageSquare,
  Download,
  FileSpreadsheet,
  HardDrive
} from 'lucide-react';
import { Tooltip } from '../../components/ui/Tooltip';
import { useToast } from '../../core/notifications/ToastContext';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { UserRole, BranchId } from '../../types/identity';
import { NagahCircularLogo } from '../../components/brand/NagahLogo';

interface HeaderProps {
  onToggleMobileSidebar: () => void;
  activeModuleTitle: string;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  currentBranch: BranchId | 'ALL';
  onChangeBranch: (branch: BranchId | 'ALL') => void;
  onOpenCommandPalette: () => void;
  onOpenNotifications: () => void;
  onOpenSyncCenter: () => void;
  onNavigateToProjector: () => void;
  onOpenGuide?: () => void;
  onOpenThemeSettings?: () => void;
  onOpenSystemLinks?: () => void;
  onOpenSystemHealth?: () => void;
  onOpenInstallModal?: () => void;
  onOpenBackupExport?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleMobileSidebar,
  currentRole,
  onChangeRole,
  currentBranch,
  onChangeBranch,
  onOpenCommandPalette,
  onOpenNotifications,
  onOpenSyncCenter,
  onNavigateToProjector,
  onOpenGuide, 
  onOpenThemeSettings,
  onOpenSystemLinks,
  onOpenSystemHealth,
  onOpenInstallModal,
  onOpenBackupExport,
  onLogout,
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [currentDateStr, setCurrentDateStr] = useState('الخميس، ٢٧ أغسطس ٢٠٢٦');
  const [currentTimeOnlyStr, setCurrentTimeOnlyStr] = useState('٠٣:٤٥ م');

  const { celebrate } = useToast();
  const [showCalendarMenu, setShowCalendarMenu] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  // Basic mock calendar state for month navigation
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());

  const handleDateSelect = (day: number) => {
    const newDate = new Date(calendarYear, calendarMonth, day);
    setSelectedDate(newDate);
    setShowCalendarMenu(false);
    celebrate(`تم تغيير تاريخ النظام إلى ${newDate.toLocaleDateString('ar-EG')} وجاري تحديث الإحصائيات`);
    window.dispatchEvent(new CustomEvent('SYSTEM_DATE_CHANGED', { detail: newDate }));
  };

  const handleResetDate = () => {
    setSelectedDate(null);
    setCalendarMonth(new Date().getMonth());
    setCalendarYear(new Date().getFullYear());
    celebrate('تم إعادة النظام لليوم الحالي');
    window.dispatchEvent(new CustomEvent('SYSTEM_DATE_CHANGED', { detail: null }));
  };

  // Calendar rendering helpers
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanksArray = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  const monthNamesArabic = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];


  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // If a date is selected, use that date but keep current time
      const displayDate = selectedDate ? new Date(selectedDate) : now;
      if (selectedDate) {
        displayDate.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
      }
      
      try {
        const timeString = displayDate.toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
        const dateString = displayDate.toLocaleDateString('ar-EG', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        setCurrentDateStr(dateString);
        setCurrentTimeOnlyStr(timeString);
      } catch (e) {
        setCurrentDateStr(displayDate.toLocaleDateString());
        setCurrentTimeOnlyStr(displayDate.toLocaleTimeString());
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, [selectedDate]);

  const handleSyncClick = () => {
    setIsRotating(true);
    onOpenSyncCenter();
    setTimeout(() => setIsRotating(false), 1000);
  };

  const getBranchLabel = () => {
    if (currentBranch === 'BRANCH_NAGAH') return 'فرع النجاح (المقر)';
    if (currentBranch === 'BRANCH_BADR') return 'فرع بدر';
    return 'جميع الفروع';
  };

  return (
    <header 
      className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-md text-slate-100 border-b border-slate-800/80 px-3 sm:px-6 shadow-md select-none" 
      dir="rtl"
    >
      {/* ========================================================================= */}
      {/* MOBILE COMPACT TOP BAR (<lg) */}
      {/* ========================================================================= */}
      <div className="flex lg:hidden items-center justify-between h-14 gap-2">
        {/* Right: Menu & Logo */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleMobileSidebar}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer active:scale-95"
            aria-label="القائمة الجانبية"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-1.5">
            <NagahCircularLogo size={28} />
            <span className="font-black text-xs sm:text-sm text-slate-100 font-sans tracking-wide">
              النجاح <span className="text-amber-400 text-[10px] font-bold font-mono">NAGAH</span>
            </span>
          </div>
        </div>

        {/* Center: Brand Center */}
        <div className="flex items-center">
          <span className="text-[11px] font-black text-amber-400/90 font-mono tracking-widest uppercase">
            HUB v2.6
          </span>
        </div>

        {/* Left: Quick Actions */}
        <div className="flex items-center gap-1">
          <LanguageToggle variant="badge" className="bg-slate-800 border-slate-700 text-amber-400 text-xs" />

          <button
            onClick={onOpenCommandPalette}
            className="w-7.5 h-7.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer active:scale-95"
            title="بحث سريع"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onOpenNotifications}
            className="relative w-7.5 h-7.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer active:scale-95"
            title="الإشعارات"
          >
            <Bell className="w-3.5 h-3.5" />
            <span className="absolute -top-0.5 -right-0.5 px-1 py-0.2 bg-rose-500 text-white rounded-full text-[9px] font-black">
              3
            </span>
          </button>

          <button
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="relative w-7.5 h-7.5 rounded-lg bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center shadow-xs cursor-pointer active:scale-95"
          >
            1
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP REFINED TOP BAR (lg+) */}
      {/* ========================================================================= */}
      <div className="hidden lg:flex items-center justify-between h-14 gap-2">
        {/* Right Side: Brand Logo, Title & Branch Selector */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onToggleMobileSidebar}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-colors cursor-pointer"
            aria-label="قائمة التنقل"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <NagahCircularLogo size={30} withShadow={true} />
            <span className="font-black text-xs sm:text-sm text-slate-100 font-sans tracking-wide">
              النجاح للتدريب والاستشارات
            </span>
          </div>

          {/* Branch Selector */}
          <div className="relative">
            <button
              onClick={() => setShowBranchMenu(!showBranchMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/70 text-[11px] font-bold transition-all cursor-pointer"
            >
              <Building2 className="w-3 h-3 text-amber-400" />
              <span>{getBranchLabel()}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showBranchMenu && (
              <div className="absolute right-0 mt-2 w-52 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-50 p-1.5 space-y-1 text-xs">
                {[
                  { id: 'ALL', label: 'جميع الفروع المركزية' },
                  { id: 'BRANCH_NAGAH', label: 'فرع النجاح (المقر الرئيسي)' },
                  { id: 'BRANCH_BADR', label: 'فرع مدينة بدر (مجمع الأمل)' },
                ].map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      onChangeBranch(b.id as any);
                      setShowBranchMenu(false);
                    }}
                    className={`w-full text-right px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer ${
                      currentBranch === b.id
                        ? 'bg-amber-500/20 text-amber-400 font-bold'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span>{b.label}</span>
                    {currentBranch === b.id && <span className="text-amber-400 font-black">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center: System Status Indicator & Calendar Picker */}
        <div className="flex items-center justify-center shrink-0 relative min-w-0 px-1">
          <div className="flex items-center gap-1.5">
            <button 
              onClick={() => setShowCalendarMenu(!showCalendarMenu)}
              className={`flex items-center gap-2 px-3 py-1 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap select-none ${
                selectedDate 
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20' 
                  : 'bg-slate-800/80 border-slate-700/60 text-slate-200 hover:bg-slate-700/80 shadow-xs'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-slate-200 font-bold">{currentDateStr}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-900/90 text-amber-400 font-mono text-[11px] border border-slate-700/70 shrink-0">
                {currentTimeOnlyStr}
              </span>
            </button>
            
            {selectedDate && (
              <Tooltip content="العودة لليوم الحالي">
                <button
                  onClick={handleResetDate}
                  className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-all cursor-pointer shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
            )}
          </div>

          {/* Modern Calendar Dropdown */}
          {showCalendarMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowCalendarMenu(false)} />
              <div className="absolute top-11 left-1/2 -translate-x-1/2 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-50 p-3 select-none">
                <div className="flex items-center justify-between mb-3 text-slate-200">
                  <button 
                    onClick={() => {
                      if (calendarMonth === 0) { setCalendarMonth(11); setCalendarYear(y => y - 1); }
                      else setCalendarMonth(m => m - 1);
                    }}
                    className="p-1 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    <ChevronRightIcon className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold">{monthNamesArabic[calendarMonth]} {calendarYear}</span>
                  <button 
                    onClick={() => {
                      if (calendarMonth === 11) { setCalendarMonth(0); setCalendarYear(y => y + 1); }
                      else setCalendarMonth(m => m + 1);
                    }}
                    className="p-1 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    <ChevronLeftIcon className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="grid grid-cols-7 gap-1 text-center mb-2">
                  {['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(day => (
                    <div key={day} className="text-[10px] font-bold text-slate-500">{day}</div>
                  ))}
                </div>
                
                <div className="grid grid-cols-7 gap-1 text-center">
                  {blanksArray.map(b => <div key={`blank-${b}`} />)}
                  {daysArray.map(day => {
                    const isToday = !selectedDate && day === new Date().getDate() && calendarMonth === new Date().getMonth() && calendarYear === new Date().getFullYear();
                    const isSelected = selectedDate && day === selectedDate.getDate() && calendarMonth === selectedDate.getMonth() && calendarYear === selectedDate.getFullYear();
                    
                    return (
                      <button
                        key={day}
                        onClick={() => handleDateSelect(day)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isSelected ? 'bg-amber-500 text-slate-900 shadow-md scale-110' : 
                          isToday ? 'bg-slate-700 text-amber-400 border border-amber-500/30' : 
                          'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Left Side: Actions & Profile */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Sync Button */}
          <Tooltip content="المزامنة السحابية وتحديث السجلات">
            <button
              onClick={handleSyncClick}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700/60 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="مزامنة وتحديث"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRotating ? 'animate-spin' : ''}`} />
            </button>
          </Tooltip>

          {/* Projector Mode */}
          <Tooltip content="وضع العرض على البروجيكتور والمعامل">
            <button
              onClick={onNavigateToProjector}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-400 border border-slate-700/60 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="وضع العرض"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {/* Install App Button */}
          <Tooltip content="تثبيت التطبيق على سطح المكتب والموبايل والتابلت">
            <button
              onClick={onOpenInstallModal}
              className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="تثبيت التطبيق"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {/* AI Guide */}
          <Tooltip content="المساعد الذكي للأنشطة والتقييمات">
            <button
              onClick={onOpenGuide}
              className="relative w-8 h-8 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="المساعد الذكي"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {/* Search */}
          <Tooltip content="البحث السريع أو فتح الأوامر (Ctrl+K)">
            <button
              onClick={onOpenCommandPalette}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="بحث سريع"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {/* Notifications */}
          <Tooltip content="مركز الإشعارات">
            <button
              onClick={onOpenNotifications}
              className="relative w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="التنبيهات"
            >
              <Bell className="w-3.5 h-3.5" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
            </button>
          </Tooltip>

          {/* Language Switcher */}
          <LanguageToggle variant="compact" className="bg-slate-800/90 border-slate-700/80 text-slate-200 hover:bg-slate-700 hover:text-amber-400 text-xs py-1" />

          {/* User Profile / Role Pill */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 px-2 py-1 rounded-lg border border-slate-700/80 transition-all cursor-pointer text-right"
            >
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
              
              <div className="hidden xl:flex flex-col items-end">
                <span className="text-[11px] font-black text-slate-100 leading-tight">
                  المدير العام
                </span>
                <span className="text-[9px] font-bold text-amber-400 leading-tight">
                  Super Admin
                </span>
              </div>

              <div className="w-6 h-6 rounded-md bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center shadow-xs">
                1
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Role Switcher Modal Dropdown */}
      {showRoleMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowRoleMenu(false)} />
          <div className="absolute left-2 sm:left-6 top-14 sm:top-16 w-56 max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-50 p-2 space-y-1 text-xs">
            <div className="px-2 py-1.5 border-b border-slate-800 text-[11px] font-bold text-slate-400">
              تبديل صلاحيات العرض:
            </div>
            {[
              { role: 'SUPER_ADMIN', label: 'المدير العام (Super Admin)' },
              { role: 'ADMIN', label: 'إدارة المركز والفرع' },
              { role: 'TRAINER', label: 'المدرب المحاضر' },
              { role: 'STUDENT', label: 'بوابة المتدرب' },
              { role: 'PARENT', label: 'بوابة ولي الأمر' },
              { role: 'DEVELOPER', label: 'وضع المطور ومسؤول المعمل' },
            ].map((item) => (
              <button
                key={item.role}
                onClick={() => {
                  onChangeRole(item.role as UserRole);
                  setShowRoleMenu(false);
                }}
                className={`w-full text-right px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer ${
                  currentRole === item.role
                    ? 'bg-amber-500/20 text-amber-400 font-bold'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>{item.label}</span>
                {currentRole === item.role && <span className="text-amber-400 font-black">✓</span>}
              </button>
            ))}

            {onLogout && (
              <div className="pt-1 border-t border-slate-800">
                <button
                  onClick={() => {
                    setShowRoleMenu(false);
                    onLogout();
                  }}
                  className="w-full text-right px-2.5 py-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40 flex items-center gap-1.5 cursor-pointer font-bold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>تسجيل الخروج</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </header>
  );
};
