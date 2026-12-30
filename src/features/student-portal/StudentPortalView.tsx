import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Award, 
  Sparkles, 
  FileText, 
  Trophy, 
  CheckCircle2, 
  Clock, 
  Zap, 
  QrCode, 
  Printer, 
  Copy, 
  LayoutDashboard,
  LogOut,
  ChevronRight,
  Palette,
  Headphones,
  UploadCloud,
  Users,
  CreditCard,
  UserCheck,
  FileQuestion,
  Receipt,
  Bell,
  Star,
  Flame,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  Share2,
  Download,
  Wifi,
  Globe,
  Camera,
  ExternalLink,
  MessageSquare,
  Check,
  Coins,
  Medal,
  GraduationCap,
  MapPin,
  User,
  Phone,
  Mail,
  Github,
  Linkedin,
  Compass,
  Radio,
  Play
} from 'lucide-react';
import { DEMO_STUDENTS } from '../../core/constants/demoData';
import { useLanguage } from '../../core/i18n/LanguageContext';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { Tooltip } from '../../components/ui/Tooltip';
import { ThemeSettingsModal } from '../../components/ThemeSettingsModal';
import { NextLectureCountdownWidget } from '../../components/NextLectureCountdownWidget';
import { StudentLanguageLabView } from '../language-lab/components/StudentLanguageLabView';
import { FahimniAiAssistant } from './components/FahimniAiAssistant';
import { AiHomeworkAnalyzerModal } from './components/AiHomeworkAnalyzerModal';
import { CommunityFeedView } from '../community/CommunityFeedView';
import { useToast } from '../../core/notifications/ToastContext';
import { InstallAppModal } from '../../components/InstallAppModal';
import { UniversalShareModal } from '../../components/UniversalShareModal';

// 9 Pillars Sub-components
import { StudentPortalTab } from './types/studentPortalTypes';
import { SmartStudentIdCardModal } from './components/SmartStudentIdCardModal';
import { CourseHubSection } from './components/CourseHubSection';
import { AttendanceExcuseSection } from './components/AttendanceExcuseSection';
import { FinancialLedgerSection } from './components/FinancialLedgerSection';
import { ExamsAssessmentSection } from './components/ExamsAssessmentSection';
import { CertificatesRepoSection } from './components/CertificatesRepoSection';
import { GamificationLeaderboardSection } from './components/GamificationLeaderboardSection';
import { SurveysFeedbackSection } from './components/SurveysFeedbackSection';
import { NotificationsCenterModal } from './components/NotificationsCenterModal';

interface StudentPortalViewProps {
  onExit?: () => void;
}

// Banner Covers Presets
const BANNER_PRESETS = [
  {
    id: 'cyber-dark',
    name: 'سايبر داكن',
    gradient: 'from-slate-950 via-indigo-950 to-slate-900',
    pattern: 'radial-gradient(ellipse at top, rgba(99,102,241,0.25), transparent 70%)'
  },
  {
    id: 'solar-gold',
    name: 'الذهب الملكي',
    gradient: 'from-amber-950 via-slate-900 to-slate-950',
    pattern: 'radial-gradient(ellipse at top, rgba(245,158,11,0.25), transparent 70%)'
  },
  {
    id: 'deep-emerald',
    name: 'زمرد النجاح',
    gradient: 'from-emerald-950 via-slate-900 to-slate-950',
    pattern: 'radial-gradient(ellipse at top, rgba(16,185,129,0.25), transparent 70%)'
  },
  {
    id: 'royal-purple',
    name: 'البنفسج التقني',
    gradient: 'from-purple-950 via-indigo-950 to-slate-950',
    pattern: 'radial-gradient(ellipse at top, rgba(168,85,247,0.25), transparent 70%)'
  }
];

export const StudentPortalView: React.FC<StudentPortalViewProps> = ({ onExit }) => {
  const { t, isRTL, dir } = useLanguage();
  const { showToast, celebrate } = useToast();

  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<StudentPortalTab>('DASHBOARD');
  
  // Student state
  const [selectedStudentIndex, setSelectedStudentIndex] = useState(() => {
    const code = localStorage.getItem('nagah_selected_student_code');
    if (code) {
      const idx = DEMO_STUDENTS.findIndex(s => s.studentCode === code);
      if (idx !== -1) return idx;
    }
    return 0;
  });
  const selectedStudent = DEMO_STUDENTS[selectedStudentIndex] || DEMO_STUDENTS[0];
  const [studentXp, setStudentXp] = useState(selectedStudent.xpPoints);
  const [studentCoins, setStudentCoins] = useState(selectedStudent.coinsCount);
  const [currentAvatar, setCurrentAvatar] = useState(selectedStudent.avatarUrl);
  const [selectedBanner, setSelectedBanner] = useState(BANNER_PRESETS[0]);
  const [isBannerSelectorOpen, setIsBannerSelectorOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Homework analyzer modal
  const [isHomeworkModalOpen, setIsHomeworkModalOpen] = useState(false);
  const [selectedHomeworkForGrading, setSelectedHomeworkForGrading] = useState<string>(
    'واجب بايثون 04: كتابة دالة حساب المتوسط وحلقة التحقق'
  );

  // Online status monitor
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleGradingComplete = (xpEarned: number, newScore: number) => {
    setStudentXp(prev => prev + xpEarned);
    celebrate(`🎉 حصلت على +${xpEarned} نقطة XP بنتيجة ${newScore}%!`);
  };

  const handleExamScoreEarned = (xpEarned: number) => {
    setStudentXp(prev => prev + xpEarned);
  };

  const handleSurveySubmitted = (bonusXp: number) => {
    setStudentXp(prev => prev + bonusXp);
  };

  const handleRedeemReward = (costXp: number, rewardTitle: string) => {
    setStudentXp(prev => Math.max(0, prev - costXp));
  };

  const handleCopyStudentCode = () => {
    navigator.clipboard.writeText(selectedStudent.studentCode);
    setCopiedCode(true);
    showToast(`📋 تم نسخ كود الطالب: ${selectedStudent.studentCode}`);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const studentDisplayName = selectedStudent.nameArabic;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500/30 selection:text-amber-200" dir={dir}>
      
      {/* 🌟 1. STICKY TOP APP BAR (MODERN SLATE DARK THEME) */}
      <header className="bg-slate-900/90 backdrop-blur-xl border-b border-slate-800/80 shadow-2xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            
            {/* Left: Brand & Live Connectivity Indicator */}
            <div className="flex items-center gap-3.5">
              <div 
                onClick={() => setActiveTab('DASHBOARD')} 
                className="flex items-center gap-2.5 cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
                  <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                    <GraduationCap className="w-5 h-5 text-amber-400" />
                  </div>
                </div>
                <div className="hidden sm:block">
                  <div className="text-sm font-black tracking-tight text-white flex items-center gap-1.5">
                    <span>بوابة المتدرب</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">Hub v3.5</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium">النجاح للتدريب والاستشارات</div>
                </div>
              </div>

              {/* Online/Offline Live Badge */}
              <div 
                className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  isOnline 
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' 
                    : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                }`}
                title={isOnline ? 'متصل ومحدث لحظياً بالسيرفر المركزي' : 'غير متصل بالإنترنت (يعمل في وضع التخزين المحلي)'}
              >
                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                <span>{isOnline ? 'متصل بالشبكة' : 'أوفلاين'}</span>
              </div>
            </div>

            {/* Middle: Fast Stats Indicators */}
            <div className="hidden lg:flex items-center gap-3">
              {/* XP Wallet */}
              <button 
                onClick={() => setActiveTab('GAMIFICATION')}
                className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-800 border border-amber-500/30 px-3 py-1.5 rounded-xl shadow-md cursor-pointer transition-all hover:scale-102"
                title="محفظة نقاط التميز"
              >
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400/30" />
                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold block leading-none">نقاط XP</span>
                  <span className="text-amber-400 font-mono font-black text-xs">{studentXp}</span>
                </div>
              </button>

              {/* Coins Wallet */}
              <button 
                onClick={() => setActiveTab('GAMIFICATION')}
                className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-800 border border-amber-400/25 px-3 py-1.5 rounded-xl shadow-md cursor-pointer transition-all hover:scale-102"
                title="رصيد عملات النجاح"
              >
                <Coins className="w-4 h-4 text-amber-300" />
                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold block leading-none">العملات</span>
                  <span className="text-amber-300 font-mono font-black text-xs">{studentCoins}</span>
                </div>
              </button>

              {/* Streak */}
              <button 
                onClick={() => setActiveTab('GAMIFICATION')}
                className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-800 border border-orange-500/30 px-3 py-1.5 rounded-xl shadow-md cursor-pointer transition-all hover:scale-102"
                title="سلسلة الانضباط اليومي"
              >
                <Flame className="w-4 h-4 text-orange-400 fill-orange-400/30" />
                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold block leading-none">الانضباط</span>
                  <span className="text-orange-400 font-mono font-black text-xs">{selectedStudent.learningStreakDays} أيام</span>
                </div>
              </button>

              {/* Attendance */}
              <button 
                onClick={() => setActiveTab('ATTENDANCE_EXCUSES')}
                className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-800 border border-emerald-500/30 px-3 py-1.5 rounded-xl shadow-md cursor-pointer transition-all hover:scale-102"
                title="سجل الحضور"
              >
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold block leading-none">الحضور</span>
                  <span className="text-emerald-400 font-mono font-black text-xs">{selectedStudent.attendanceRatePercent}%</span>
                </div>
              </button>
            </div>

            {/* Right: Actions, Tools, Notifications & Logout */}
            <div className="flex items-center gap-2">
              
              {/* PWA Install Trigger */}
              <Tooltip content="تثبيت التطبيق على جهازك (PWA App)">
                <button
                  onClick={() => setIsInstallModalOpen(true)}
                  className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-700/80 bg-slate-800/70 hover:bg-slate-700 text-slate-200 hover:text-amber-300 transition-all cursor-pointer shadow-md flex items-center gap-1.5 text-xs font-bold"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span className="hidden md:inline">تثبيت التطبيق</span>
                </button>
              </Tooltip>

              {/* Universal Share Trigger */}
              <Tooltip content="مشاركة ملف المتدرب أو رابط المنظومة">
                <button
                  onClick={() => setIsShareModalOpen(true)}
                  className="p-2 rounded-xl border border-slate-700/80 bg-slate-800/70 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shadow-md"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </Tooltip>

              {/* Smart ID Card Trigger */}
              <Tooltip content="بطاقة الهوية الرقمية الذكية (Smart ID)">
                <button
                  onClick={() => setIsIdCardOpen(true)}
                  className="p-2 rounded-xl border border-amber-400/40 bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 transition-colors cursor-pointer shadow-md flex items-center gap-1.5 text-xs font-bold"
                >
                  <QrCode className="w-4 h-4" />
                  <span className="hidden sm:inline">الهوية الذكية</span>
                </button>
              </Tooltip>

              {/* Notifications Center Trigger */}
              <Tooltip content="مركز التنبيهات والإشعارات">
                <button
                  onClick={() => setIsNotificationsOpen(true)}
                  className="relative p-2 rounded-xl border border-indigo-500/40 bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 transition-colors cursor-pointer shadow-md"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500" />
                </button>
              </Tooltip>

              {/* Theme Settings Selector */}
              <Tooltip content={t('action.theme', 'نظام الألوان والمظهر')}>
                <button
                  onClick={() => setIsThemeOpen(true)}
                  className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer shadow-md"
                >
                  <Palette className="w-4 h-4" />
                </button>
              </Tooltip>

              {/* Language Switcher */}
              <LanguageToggle variant="compact" />

              {/* Logout */}
              {onExit && (
                <Tooltip content={t('action.logout', 'تسجيل الخروج')}>
                  <button
                    onClick={onExit}
                    className="p-2 rounded-xl border border-rose-800/60 bg-rose-950/40 hover:bg-rose-900/80 text-rose-300 transition-colors cursor-pointer shadow-md"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </Tooltip>
              )}
            </div>

          </div>
        </div>

        {/* 11 Pillars Horizontal Scrollable Tabs */}
        <div className="border-t border-slate-800/80 bg-slate-950/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-1.5 py-2 overflow-x-auto no-scrollbar">
              {[
                { id: 'DASHBOARD', label: 'الرئيسية والمؤشرات', icon: LayoutDashboard },
                { id: 'COURSES', label: 'الدورات والواجبات (LMS)', icon: BookOpen },
                { id: 'ATTENDANCE_EXCUSES', label: 'الحضور والأعذار', icon: UserCheck },
                { id: 'FINANCIAL', label: 'المركز المالي والإيصالات', icon: CreditCard },
                { id: 'EXAMS', label: 'مركز الاختبارات الفوري', icon: FileQuestion },
                { id: 'CERTIFICATES', label: 'الشهادات والتحقق الموثق', icon: Award },
                { id: 'GAMIFICATION', label: 'لوحة الشرف والمكافآت', icon: Trophy },
                { id: 'COMMUNITY', label: 'جدار المجتمع والتحديات', icon: Users },
                { id: 'AI_TUTOR', label: 'فهمني (AI Study Tutor)', icon: Sparkles },
                { id: 'LANGUAGE_LAB', label: 'معمل اللغات والترجمة', icon: Headphones },
                { id: 'FEEDBACK', label: 'استبيان الجودة والتقييم', icon: Star },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as StudentPortalTab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* 🌟 2. HERO PROFILE HEADER (LINKEDIN / FACEBOOK / COURSERA SOCIAL & ACADEMIC BANNER) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        <div className="relative rounded-3xl overflow-hidden border border-slate-800/90 shadow-2xl bg-slate-900">
          
          {/* Customizable Cover Banner */}
          <div 
            className={`h-36 sm:h-48 w-full bg-gradient-to-r ${selectedBanner.gradient} relative transition-all duration-500`}
            style={{ backgroundImage: selectedBanner.pattern }}
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] opacity-70" />
            
            {/* Top Right: Banner Customizer Button */}
            <div className="absolute top-3 left-3 z-10">
              <button
                onClick={() => setIsBannerSelectorOpen(!isBannerSelectorOpen)}
                className="px-3 py-1.5 rounded-xl bg-slate-950/60 hover:bg-slate-950/90 backdrop-blur-md border border-white/20 text-slate-200 hover:text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>تخصيص الغلاف</span>
              </button>

              {/* Banner Selector Dropdown */}
              {isBannerSelectorOpen && (
                <div className="absolute top-10 left-0 w-48 bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-2xl p-2 shadow-2xl z-20 space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-400 px-2 py-0.5">اختر نمط الغلاف:</div>
                  {BANNER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setSelectedBanner(preset);
                        setIsBannerSelectorOpen(false);
                        showToast(`🎨 تم تفعيل غلاف: ${preset.name}`);
                      }}
                      className={`w-full text-right px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between transition-colors ${
                        selectedBanner.id === preset.id
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span>{preset.name}</span>
                      {selectedBanner.id === preset.id && <Check className="w-3 h-3 text-amber-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Watermark Logo */}
            <div className="absolute bottom-2 left-4 text-white/10 font-black font-mono text-3xl select-none hidden sm:block">
              NAGAH HUB
            </div>
          </div>

          {/* Profile Identity Details Bar */}
          <div className="px-5 pb-5 pt-0 relative bg-slate-900/90 backdrop-blur-md">
            <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 -mt-14 sm:-mt-16">
              
              {/* Left Identity: Avatar + Names + Badges */}
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
                
                {/* Smart Avatar */}
                <div className="relative group">
                  <img
                    src={currentAvatar}
                    alt={studentDisplayName}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-slate-900 bg-slate-950 shadow-2xl ring-2 ring-amber-400/40 group-hover:scale-102 transition-transform"
                  />
                  <div 
                    onClick={() => {
                      const nextIndex = (selectedStudentIndex + 1) % DEMO_STUDENTS.length;
                      setSelectedStudentIndex(nextIndex);
                      setCurrentAvatar(DEMO_STUDENTS[nextIndex].avatarUrl);
                      showToast(`👤 تم تبديل ملف المتدرب إلى: ${DEMO_STUDENTS[nextIndex].nameArabic}`);
                    }}
                    className="absolute bottom-0 right-0 p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl cursor-pointer shadow-lg border-2 border-slate-900 transition-colors"
                    title="تبديل صورة / متدرب تجريبي"
                  >
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div className="absolute -top-2 -left-2 px-2 py-0.5 rounded-full bg-indigo-600 text-white font-black text-[10px] border border-indigo-400 shadow-md">
                    المستوى {selectedStudent.level}
                  </div>
                </div>

                {/* Name & Academic Meta */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black text-white">{studentDisplayName}</h1>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                      <Medal className="w-3 h-3 text-amber-400" />
                      <span>متدرب متميز</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                    {/* Copyable Student Code */}
                    <button
                      onClick={handleCopyStudentCode}
                      className="font-mono bg-slate-800 hover:bg-slate-700 px-2.5 py-0.5 rounded-lg text-amber-400 font-bold border border-slate-700 cursor-pointer flex items-center gap-1 transition-colors"
                      title="انقر لنسخ كود الطالب"
                    >
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{selectedStudent.studentCode}</span>
                    </button>

                    <span>•</span>
                    <span className="text-indigo-300 font-bold flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{selectedStudent.courseNameArabic || 'مسار بايثون والذكاء الاصطناعي'}</span>
                    </span>

                    <span>•</span>
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-500" />
                      <span>{selectedStudent.groupNameArabic || 'مجموعة A1'}</span>
                    </span>

                    <span>•</span>
                    <span className="text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{selectedStudent.branchId === 'BRANCH_BADR' ? 'فرع مدينة بدر' : 'فرع النجاح الرئيسي'}</span>
                    </span>
                  </div>
                </div>

              </div>

              {/* Right Action Chips & Social Portfolios */}
              <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end pt-2 md:pt-0">
                <button
                  onClick={() => setIsIdCardOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
                >
                  <QrCode className="w-4 h-4 text-amber-400" />
                  <span>بطاقتي الرقمية</span>
                </button>

                <button
                  onClick={() => {
                    showToast('تم إرسال إشعار مباشر لمدرب المسار (د. محمد رمضان بخيت) 💬');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                  <span>مراسلة المدرب</span>
                </button>

                {/* Social Badges */}
                <div className="flex items-center gap-1 border-r border-slate-800 pr-2">
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                    title="مستودع GitHub للمتدرب"
                  >
                    <Github className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-sky-400 transition-colors"
                    title="الملف الشخصي على LinkedIn"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* 🌟 3. MAIN CONTENT AREA WITH 11 PILLARS */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        
        {/* Prominent Next Lecture Countdown Timer Banner */}
        <NextLectureCountdownWidget
          variant="banner"
          lectureTitle="معمل بايثون والتفكير المنطقي - الجلسة القادمة 🐍"
          trainerName="د. محمد رمضان بخيت"
          groupName="المجموعة A1 - القاعة الذكية 02"
          roomOrLab="معمل الحاسب الرئيسي 07 - PC-LAB-07"
          onLaunchLecture={() => {
            celebrate('جاري الانضمام للمحاضرة وتفعيل شاشة العمل للطلبة... 🚀');
          }}
        />

        {/* 1️⃣ PILLAR 1: DASHBOARD & FAST OVERVIEW */}
        {activeTab === 'DASHBOARD' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Quick KPI Overview Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div 
                onClick={() => setActiveTab('COURSES')}
                className="bg-slate-900 border border-slate-800 hover:border-indigo-500/40 p-4 rounded-3xl shadow-xl space-y-1 cursor-pointer transition-all hover:scale-102"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-bold">الدورات المسجلة</span>
                  <BookOpen className="w-4 h-4 text-indigo-400" />
                </div>
                <span className="text-2xl font-black font-mono text-white block">2</span>
                <span className="text-[10px] text-emerald-400 font-bold block">+1 دورة مكتملة</span>
              </div>

              <div 
                onClick={() => setActiveTab('ATTENDANCE_EXCUSES')}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/40 p-4 rounded-3xl shadow-xl space-y-1 cursor-pointer transition-all hover:scale-102"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-bold">نسبة الحضور</span>
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="text-2xl font-black font-mono text-emerald-400 block">{selectedStudent.attendanceRatePercent}%</span>
                <span className="text-[10px] text-slate-400 block">ملتزم بالمعمل</span>
              </div>

              <div 
                onClick={() => setActiveTab('FINANCIAL')}
                className="bg-slate-900 border border-slate-800 hover:border-amber-500/40 p-4 rounded-3xl shadow-xl space-y-1 cursor-pointer transition-all hover:scale-102"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-bold">المتبقي المالي</span>
                  <CreditCard className="w-4 h-4 text-amber-400" />
                </div>
                <span className="text-2xl font-black font-mono text-amber-400 block">800 ج.م</span>
                <span className="text-[10px] text-slate-400 block">القسط القادم: 05 سبتمبر</span>
              </div>

              <div 
                onClick={() => setActiveTab('GAMIFICATION')}
                className="bg-slate-900 border border-slate-800 hover:border-orange-500/40 p-4 rounded-3xl shadow-xl space-y-1 cursor-pointer transition-all hover:scale-102"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-bold">سلسلة الانضباط</span>
                  <Flame className="w-4 h-4 text-orange-400" />
                </div>
                <span className="text-2xl font-black font-mono text-orange-400 block">{selectedStudent.learningStreakDays} أيام 🔥</span>
                <span className="text-[10px] text-amber-400 font-bold block">{studentXp} XP مكتسبة</span>
              </div>
            </div>

            {/* Quick Action Pillars Launcher */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'بطاقة الهوية الرقمية', icon: QrCode, onClick: () => setIsIdCardOpen(true), color: 'text-amber-400' },
                { label: 'تسليم الواجبات (AI)', icon: UploadCloud, onClick: () => { setSelectedHomeworkForGrading('واجب بايثون 04: كتابة دالة حساب المتوسط وحلقة التحقق'); setIsHomeworkModalOpen(true); }, color: 'text-indigo-400' },
                { label: 'تقديم عذر رسمي', icon: FileText, onClick: () => setActiveTab('ATTENDANCE_EXCUSES'), color: 'text-rose-400' },
                { label: 'إيصالات السداد المالي', icon: Receipt, onClick: () => setActiveTab('FINANCIAL'), color: 'text-emerald-400' },
                { label: 'الاختبارات الفورية', icon: FileQuestion, onClick: () => setActiveTab('EXAMS'), color: 'text-cyan-400' },
                { label: 'الشهادات المعتمدة', icon: Award, onClick: () => setActiveTab('CERTIFICATES'), color: 'text-purple-400' },
              ].map((act, i) => {
                const Icon = act.icon;
                return (
                  <button
                    key={i}
                    onClick={act.onClick}
                    className="p-3.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 rounded-2xl text-center space-y-2 transition-all cursor-pointer shadow-lg group"
                  >
                    <Icon className={`w-5 h-5 mx-auto ${act.color} group-hover:scale-110 transition-transform`} />
                    <span className="text-xs font-bold text-slate-200 block">{act.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Learning Track & Missions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-indigo-400" />
                    <span>مسار التعلم والتحديات الأسبوعية النشطة</span>
                  </h3>
                  <button
                    onClick={() => setActiveTab('AI_TUTOR')}
                    className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>مساعد فهمني الذكي</span>
                  </button>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
                  {selectedStudent.missions.map((mission) => (
                    <div 
                      key={mission.id} 
                      className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800/40 transition-all"
                    >
                      <div className={`p-2 rounded-xl mt-0.5 ${mission.isCompleted ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'}`}>
                        {mission.isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                            {mission.titleArabic}
                          </h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            mission.isCompleted ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}>
                            {mission.isCompleted ? 'مكتمل (+150 XP)' : 'قيد الإنجاز'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          الموعد المحدد: {mission.deadline}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Badges Preview */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    <span>أوسمة التميز المكتسبة</span>
                  </h3>
                  <button
                    onClick={() => setActiveTab('GAMIFICATION')}
                    className="text-xs text-amber-400 hover:underline font-bold"
                  >
                    عرض الكل
                  </button>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {selectedStudent.badges.map((badge) => (
                      <div 
                        key={badge.id} 
                        className="p-3 border border-slate-800 bg-slate-950/60 rounded-2xl text-center hover:bg-amber-950/20 hover:border-amber-500/40 transition-all"
                      >
                        <Trophy className="w-6 h-6 text-amber-400 mx-auto mb-1.5" />
                        <div className="text-xs font-bold text-slate-200">{badge.nameArabic}</div>
                        <span className="text-[9px] text-emerald-400 font-mono mt-0.5 block">ممنوح رسمياً</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* 2️⃣ PILLAR 2: COURSE HUB & LMS */}
        {activeTab === 'COURSES' && (
          <div className="animate-in fade-in duration-200">
            <CourseHubSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
              onOpenAiHomeworkModal={(hwTitle) => {
                setSelectedHomeworkForGrading(hwTitle);
                setIsHomeworkModalOpen(true);
              }}
            />
          </div>
        )}

        {/* 3️⃣ PILLAR 3: ATTENDANCE & EXCUSES ENGINE */}
        {activeTab === 'ATTENDANCE_EXCUSES' && (
          <div className="animate-in fade-in duration-200">
            <AttendanceExcuseSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
              attendanceRatePercent={selectedStudent.attendanceRatePercent}
            />
          </div>
        )}

        {/* 4️⃣ PILLAR 4: FINANCIAL LEDGER & RECEIPTS */}
        {activeTab === 'FINANCIAL' && (
          <div className="animate-in fade-in duration-200">
            <FinancialLedgerSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
            />
          </div>
        )}

        {/* 5️⃣ PILLAR 5: EXAMS & ASSESSMENT */}
        {activeTab === 'EXAMS' && (
          <div className="animate-in fade-in duration-200">
            <ExamsAssessmentSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
              onExamScoreEarned={handleExamScoreEarned}
            />
          </div>
        )}

        {/* 6️⃣ PILLAR 6: VERIFIED CERTIFICATES & QR */}
        {activeTab === 'CERTIFICATES' && (
          <div className="animate-in fade-in duration-200">
            <CertificatesRepoSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
            />
          </div>
        )}

        {/* 7️⃣ PILLAR 7: GAMIFICATION & LEADERBOARD */}
        {activeTab === 'GAMIFICATION' && (
          <div className="animate-in fade-in duration-200">
            <GamificationLeaderboardSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
              currentXp={studentXp}
              currentCoins={studentCoins}
              streakDays={selectedStudent.learningStreakDays}
              badges={selectedStudent.badges}
              onRedeemReward={handleRedeemReward}
            />
          </div>
        )}

        {/* 8️⃣ PILLAR 8: QUALITY SURVEYS & FEEDBACK */}
        {activeTab === 'FEEDBACK' && (
          <div className="animate-in fade-in duration-200">
            <SurveysFeedbackSection
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
              onSurveySubmitted={handleSurveySubmitted}
            />
          </div>
        )}

        {/* 9️⃣ COMMUNITY FEED */}
        {activeTab === 'COMMUNITY' && (
          <div className="animate-in fade-in duration-200">
            <CommunityFeedView currentRole="STUDENT" currentUserName={studentDisplayName} />
          </div>
        )}

        {/* 🔟 AI STUDY TUTOR "FAHIMNI" */}
        {activeTab === 'AI_TUTOR' && (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-200">
            <FahimniAiAssistant
              studentName={studentDisplayName}
              studentCode={selectedStudent.studentCode}
              trackName="مسار بايثون والذكاء الاصطناعي"
              currentLesson="الدرس الرابع: الدوال (Functions) وحلقات التكرار (Loops)"
              xpPoints={studentXp}
            />
          </div>
        )}

        {/* 1️⃣1️⃣ STUDENT LANGUAGE LAB */}
        {activeTab === 'LANGUAGE_LAB' && (
          <div className="animate-in fade-in duration-200">
            <StudentLanguageLabView
              studentCode={selectedStudent.studentCode}
              studentName={studentDisplayName}
              hasFullAccess={false} // Simulated checking logic: (selectedStudent.enrolledInLanguageCourse && selectedStudent.hasPaidLabFees)
            />
          </div>
        )}

      </main>

      {/* Smart Student Digital ID Card Modal */}
      <SmartStudentIdCardModal
        isOpen={isIdCardOpen}
        onClose={() => setIsIdCardOpen(false)}
        student={{
          studentCode: selectedStudent.studentCode,
          nameArabic: selectedStudent.nameArabic,
          avatarUrl: currentAvatar,
          level: selectedStudent.level,
          courseNameArabic: selectedStudent.courseNameArabic,
          groupNameArabic: selectedStudent.groupNameArabic,
          branchNameArabic: selectedStudent.branchId === 'BRANCH_BADR' ? 'فرع مدينة بدر' : 'فرع النجاح الرئيسي'
        }}
      />

      {/* Notifications Modal */}
      <NotificationsCenterModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onNavigateTab={(tab) => setActiveTab(tab)}
      />

      {/* AI Homework Analyzer Modal (Rubric Evaluator) */}
      <AiHomeworkAnalyzerModal
        isOpen={isHomeworkModalOpen}
        onClose={() => setIsHomeworkModalOpen(false)}
        studentName={studentDisplayName}
        studentCode={selectedStudent.studentCode}
        homeworkTitle={selectedHomeworkForGrading}
        onGradingComplete={handleGradingComplete}
      />

      {/* PWA Install Modal */}
      <InstallAppModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* Universal Share Modal */}
      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        title={`بوابة المتدرب: ${studentDisplayName} (${selectedStudent.studentCode})`}
      />

      {/* Theme Settings Modal */}
      <ThemeSettingsModal
        isOpen={isThemeOpen}
        onClose={() => setIsThemeOpen(false)}
      />

    </div>
  );
};

