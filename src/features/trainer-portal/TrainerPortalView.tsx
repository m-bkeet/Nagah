import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Calendar, 
  Clock, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  MessageSquare,
  Github,
  Linkedin,
  Globe,
  Camera,
  MessageCircle,
  Bot,
  CheckSquare,
  QrCode,
  FileText,
  Printer, 
  Copy, 
  Star, 
  Award, 
  Users, 
  MapPin,
  Check,
  LogOut,
  Palette,
  Headphones,
  Trophy,
  Tv,
  Monitor,
  Lock,
  Unlock,
  Radio,
  Zap,
  HelpCircle,
  BarChart3,
  BookOpen,
  Layers,
  GraduationCap,
  Mic,
  DollarSign,
  UserCog,
  FolderGit2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DEMO_TRAINERS, DEMO_STUDENTS } from '../../core/constants/demoData';
import { useLanguage } from '../../core/i18n/LanguageContext';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { Tooltip } from '../../components/ui/Tooltip';
import { ThemeSettingsModal } from '../../components/ThemeSettingsModal';
import { PodiumCeremonyModal } from '../../components/PodiumCeremonyModal';
import { ProjectorModeModal } from '../../components/ProjectorModeModal';
import { TrainerLanguageLabView } from '../language-lab/components/TrainerLanguageLabView';
import { CommunityFeedView } from '../community/CommunityFeedView';
import { useToast } from '../../core/notifications/ToastContext';
import { SmartAudioPanel } from '../audio-amplifier/SmartAudioPanel';

// Subcomponents for the 10 Master Blueprint Tabs
import { TrainerSmartAttendanceTab } from './components/TrainerSmartAttendanceTab';
import { TrainerGroupsRostersTab } from './components/TrainerGroupsRostersTab';
import { TrainerAssignmentsGradingTab } from './components/TrainerAssignmentsGradingTab';
import { TrainerExamsAssessmentTab } from './components/TrainerExamsAssessmentTab';
import { TrainerMaterialsLmsTab } from './components/TrainerMaterialsLmsTab';
import { TrainerFinancialPayrollTab } from './components/TrainerFinancialPayrollTab';
import { TrainerGamificationRewardTab } from './components/TrainerGamificationRewardTab';
import { TrainerQualityReportsTab } from './components/TrainerQualityReportsTab';
import { TrainerProfileSettingsTab } from './components/TrainerProfileSettingsTab';
import { TrainerLiveFeedTab } from './components/TrainerLiveFeedTab';
import { TrainerChatDrawer } from './components/TrainerChatDrawer';
import { TrainerAttestationsModal } from '../trainers/components/TrainerAttestationsModal';
import { TrainerSmartSyllabusAndCopilotTab } from './components/TrainerSmartSyllabusAndCopilotTab';

interface TrainerPortalViewProps {
  onExit?: () => void;
}

type TrainerTab = 
  | 'COMMUNITY'
  | 'ATTENDANCE_ROSTER'
  | 'ACTIVE_GROUPS'
  | 'HOMEWORK_QUEUE'
  | 'EXAMS_ASSESSMENTS'
  | 'COURSE_MATERIALS'
  | 'FINANCIAL_PAYROLL'
  | 'POINTS_AWARDER'
  | 'QUALITY_REPORTS'
  | 'PROFILE_SETTINGS'
  | 'LIVE_SESSION'
  | 'LANGUAGE_LAB' 
  | 'AI_CO_TRAINER' 
  | 'SMART_SCHEDULE' 
  | 'TRAINER_WALL'
  | 'ATTESTATIONS_CERTIFICATES'
  | 'SMART_LESSON_PLANNER';

export const TrainerPortalView: React.FC<TrainerPortalViewProps> = ({ onExit }) => {
  const { t, isRTL, dir } = useLanguage();
  const { showToast: globalToast, celebrate, success, info } = useToast();
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isCeremonyOpen, setIsCeremonyOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  // Trainer Data
  const [trainer, setTrainer] = useState(() => {
    const trainerId = localStorage.getItem('nagah_selected_trainer_id');
    if (trainerId) {
      const found = DEMO_TRAINERS.find(t => t.id === trainerId || (t as any).legacyId === trainerId);
      if (found) return found;
    }
    return DEMO_TRAINERS[0];
  });

  useEffect(() => {
    fetch('/api/trainers')
      .then(r => r.json())
      .then(res => {
        if (res.success && res.data?.trainers && res.data.trainers.length > 0) {
          const trainerId = localStorage.getItem('nagah_selected_trainer_id');
          const foundDb = trainerId ? res.data.trainers.find((t: any) => (t.legacyId === trainerId || t.id === trainerId)) : null;
          const target = foundDb || res.data.trainers[0];
          setTrainer({
            id: target.legacyId || target.id,
            nameArabic: target.nameArabic,
            specializationArabic: target.specializationArabic || 'مدرب معتمد',
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            branchId: 'BRANCH_NAGAH',
            experienceYears: 5,
            ratingAverage: 4.9,
            activeGroupsCount: 3,
            totalStudentsTaught: 77,
            responseTimeMinutes: 3,
            todaySchedule: []
          });
        }
      })
      .catch(() => {});
  }, []);

  const [isAudioPanelOpen, setIsAudioPanelOpen] = useState(false);
  
  // Tab Management
  const isLanguageSpecialist = trainer.specializationArabic.includes('لغات') || trainer.specializationArabic.includes('English');
  const [activeTab, setActiveTab] = useState<TrainerTab>(isLanguageSpecialist ? 'LANGUAGE_LAB' : 'COMMUNITY');

  // AI Co-Trainer State
  const [lessonTopic, setLessonTopic] = useState(isRTL ? 'اللوحة الأم وتجميع الحاسوب وتطبيقات بايثون' : 'Computer Hardware & Python Automation');
  const [generatedPlan, setGeneratedPlan] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Workstation PC Controls State
  const [workstations, setWorkstations] = useState([
    { id: 'PC-01', student: 'A001 أحمد', status: 'ACTIVE', locked: false, taskProgress: '85%' },
    { id: 'PC-02', student: 'A002 مرام', status: 'ACTIVE', locked: false, taskProgress: '92%' },
    { id: 'PC-03', student: 'A003 رفيف', status: 'ACTIVE', locked: false, taskProgress: '100%' },
    { id: 'PC-04', student: 'A004 لين', status: 'ACTIVE', locked: false, taskProgress: '70%' },
    { id: 'PC-05', student: 'A005 نيروز', status: 'ACTIVE', locked: false, taskProgress: '80%' },
    { id: 'PC-06', student: 'فارغ', status: 'IDLE', locked: true, taskProgress: '-' },
  ]);

  const [attendanceList, setAttendanceList] = useState([
    { code: 'A001', name: 'أحمد محمود', pc: 'PC-01', time: '08:30 ص', status: 'PRESENT' },
    { code: 'A002', name: 'مرام خالد', pc: 'PC-02', time: '08:32 ص', status: 'PRESENT' },
    { code: 'A003', name: 'رفيف سامي', pc: 'PC-03', time: '08:35 ص', status: 'LATE' },
    { code: 'A004', name: 'لين سعيد', pc: 'PC-04', time: '08:30 ص', status: 'PRESENT' },
    { code: 'A005', name: 'نيروز حسن', pc: 'PC-05', time: '08:40 ص', status: 'ABSENT' },
  ]);
  const [selectedStudentForPoints, setSelectedStudentForPoints] = useState('A001');

  const handleMarkAllPresent = () => {
    setAttendanceList(prev => prev.map(s => ({ ...s, status: 'PRESENT' })));
    success('تم تحضير جميع الطلاب بنجاح');
  };

  const handleToggleAttendance = (code: string, status: string) => {
    setAttendanceList(prev => prev.map(s => s.code === code ? { ...s, status } : s));
    showToast(`تم تحديث حالة الطالب ${code} إلى ${status}`);
  };

  const handleAwardPoints = (pts: number) => {
    celebrate('🎉 تهانينا! تم إسناد نقاط التميز بنجاح');
    success(`تم إسناد ${pts} نقطة نجاح ⭐ للطالب ${selectedStudentForPoints} بنجاح!`);
  };

  const [homeworkSubmissions, setHomeworkSubmissions] = useState([
    {
      id: 'sub-1',
      studentCode: 'A001',
      studentName: 'أحمد محمود',
      task: 'تمرين هياكل البيانات والصفوف في بايثون',
      submittedAt: 'اليوم، 10:15 ص',
      status: 'PENDING',
      fileUrl: 'python_structures_v2.py',
      aiFeedback: 'الكود منظم جداً وتم استخدام الدوال بكفاءة عالية. موصى بمنح الدرجة الكاملة +50 XP.'
    }
  ]);

  const [isProjectorOpen, setIsProjectorOpen] = useState(false);

  const handleApproveHomework = (id: string) => {
    setHomeworkSubmissions(prev => prev.map(s => s.id === id ? { ...s, status: 'APPROVED' } : s));
    celebrate('🎉 تم اعتماد الواجب بنجاح ومنح نقاط التميز للطالب!');
  };
  const [pointsToast, setPointsToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setPointsToast(msg);
    setTimeout(() => setPointsToast(null), 3000);
  };

  const handleGeneratePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setGeneratedPlan(
        isRTL
          ? `خطة الحصة الذكية المقترحة (مدعومة بمحرك Gemini AI):\n• 00-15 دقيقة: تهيئة وتحدي سريع لمصطلحات العتاد في معمل اللغات.\n• 15-45 دقيقة: تطبيق عملي على أجهزة المعمل (PC-01 إلى PC-05) لحل تحديات بايثون.\n• 45-60 دقيقة: مسابقة Kahoot سريعة وتوزيع نقاط الـ XP والشهادات.`
          : `AI Guided Lesson Plan (Gemini Powered):\n• 00-15 min: Warm-up & vocabulary challenge in Language Lab.\n• 15-45 min: Hands-on coding challenge on Lab PCs.\n• 45-60 min: Interactive Kahoot-style quiz and XP points awarding.`
      );
    }, 600);
  };

  const handleLockAllWorkstations = (lock: boolean) => {
    setWorkstations(prev => prev.map(w => ({ ...w, locked: lock })));
    info(lock ? '🔒 تم قفل شاشات أجهزة المعمل للتركيز مع المدرب' : '🔓 تم فتح شاشات أجهزة الطلاب للتطبيق');
  };

  const trainerName = trainer.nameArabic;
  const specName = trainer.specializationArabic;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16" dir={dir}>
      
      {/* Toast Notification */}
      {pointsToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[160] bg-slate-900/95 backdrop-blur-xl border border-amber-500/50 text-amber-300 px-5 py-2.5 rounded-2xl shadow-2xl font-bold text-xs flex items-center gap-2.5 animate-bounce">
          <Zap size={18} className="text-amber-400 fill-current" />
          <span>{pointsToast}</span>
        </div>
      )}

      {/* Top Banner & Trainer Header (LinkedIn Style) */}
      <div className="bg-slate-900 border-b border-slate-800 shadow-xl pb-0 relative">
        {/* Cover Photo */}
        <div className="h-32 sm:h-48 w-full relative group">
          <img 
            src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=2000" 
            alt="Cover Banner" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
          <button className="absolute top-4 right-4 bg-slate-900/60 hover:bg-slate-900/90 text-white p-2 rounded-full backdrop-blur-md border border-slate-700 transition-colors opacity-0 group-hover:opacity-100">
            <Camera size={16} />
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative pb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end -mt-12 sm:-mt-16 gap-4">
            <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
              {/* Profile Avatar */}
              <div className="relative group">
                <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-slate-900 overflow-hidden relative bg-slate-800 shadow-xl">
                  <img
                    src={trainer.avatarUrl}
                    alt={trainerName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                    <Camera size={24} className="text-white" />
                  </div>
                </div>
                <div className="absolute bottom-2 right-2 w-4 h-4 sm:w-5 sm:h-5 bg-emerald-500 rounded-full border-2 border-slate-900 shadow-md" title="متصل الآن"></div>
              </div>

              <div className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-white">{trainerName}</h1>
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} className="text-indigo-400" />
                    {specName}
                  </span>
                </div>
                <div className="text-sm text-slate-300 mt-1 max-w-lg">
                  خبير ومطور برمجيات متقدم | مدرب معتمد في مسار الذكاء الاصطناعي وهندسة البرمجيات
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400 mt-2">
                  <span className="flex items-center gap-1"><MapPin size={12} /> مقر مركز النجاح الرئيسي</span>
                  <span>•</span>
                  <span className="text-slate-300">{trainer.totalStudentsTaught} طالب المتدربين</span>
                  <span>•</span>
                  <span className="text-emerald-400">{trainer.ratingAverage} ⭐ التقييم العام</span>
                </div>
                
                {/* Social Links */}
                <div className="flex items-center gap-2 mt-3">
                  <a href="#" className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-400 hover:text-white flex items-center justify-center transition-colors border border-slate-700">
                    <Linkedin size={14} />
                  </a>
                  <a href="#" className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors border border-slate-700">
                    <Github size={14} />
                  </a>
                  <a href="#" className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-400 hover:text-white flex items-center justify-center transition-colors border border-slate-700">
                    <Globe size={14} />
                  </a>
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto mt-2 sm:mt-0 z-10">
              <Tooltip content={t('action.theme', 'نظام الألوان')}>
                <button
                  onClick={() => setIsThemeOpen(true)}
                  className="p-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 cursor-pointer shadow-xs transition-colors"
                >
                  <Palette className="w-4 h-4" />
                </button>
              </Tooltip>

              <LanguageToggle variant="compact" />

              <button
                onClick={() => setIsAudioPanelOpen(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20 transition-colors"
              >
                <Mic className="w-4 h-4 animate-bounce" />
                <span>مكبر الصوت</span>
              </button>

              <button
                onClick={() => setIsProjectorOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-500/20 transition-colors"
              >
                <Tv className="w-4 h-4" />
                <span>وضع العرض</span>
              </button>

              {/* Ceremony Button */}
              <button
                onClick={() => setIsCeremonyOpen(true)}
                className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/20"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>حفل التتويج والـ Podium</span>
              </button>

              <div className="flex items-center gap-2 text-xs bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                <div className={`text-center px-2 ${isRTL ? 'border-l' : 'border-r'} border-slate-800`}>
                  <span className="block text-slate-400 text-[10px] font-bold">{t('trainer.rating', 'التقييم')}</span>
                  <span className="text-amber-400 font-mono font-bold text-xs">{trainer.ratingAverage} ⭐</span>
                </div>
                <div className="text-center px-2">
                  <span className="block text-slate-400 text-[10px] font-bold">{t('trainer.students', 'الطلاب')}</span>
                  <span className="text-indigo-400 font-mono font-bold text-xs">{trainer.totalStudentsTaught}</span>
                </div>
              </div>

              {onExit && (
                <Tooltip content={t('action.logout', 'تسجيل الخروج')}>
                  <button
                    onClick={onExit}
                    className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 cursor-pointer shadow-xs"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </Tooltip>
              )}
            </div>
          </div>

          {/* Navigation Tabs (Operational Workspace) */}
          <div className="flex items-center gap-1.5 mt-3 overflow-x-auto no-scrollbar border-t border-slate-800/80 pt-2">
            {[
              { id: 'LIVE_SESSION', label: 'لوحة الحصة وإدارة المعمل', icon: Tv },
              { id: 'COMMUNITY', label: 'جدار المجتمع والمشاريع', icon: Users },
              { id: 'ATTENDANCE_ROSTER', label: 'المجموعات والطلاب والتحويل 👥', icon: Users },
              { id: 'SMART_LESSON_PLANNER', label: 'خطة سير الدروس 8 ساعات/شهر 📅', icon: Calendar },
              { id: 'AI_CO_TRAINER', label: 'المساعد التعليمي وتحويل الكتب 📽️', icon: Sparkles },
              { id: 'ATTESTATIONS_CERTIFICATES', label: 'إفادات وشهادات المدربين 📜', icon: Award },
              { id: 'POINTS_AWARDER', label: 'إسناد نقاط الـ XP', icon: Star },
              { id: 'EXAMS_ASSESSMENTS', label: 'التقييمات والاختبارات', icon: Award },
              { id: 'LANGUAGE_LAB', label: 'معمل اللغات للمدرب', icon: Headphones },
              { id: 'HOMEWORK_QUEUE', label: 'اعتماد الواجبات', icon: FileText },
              { id: 'SMART_SCHEDULE', label: 'الجدول وفحص التعارضات', icon: Calendar },
              { id: 'TRAINER_WALL', label: 'بطاقة المدرب والشهادات', icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TrainerTab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-5 sm:px-6">

        {/* ========================================================================= */}
        {/* TAB 1: LIVE SESSION & LAB PC CONTROL */}
        {/* ========================================================================= */}
        {activeTab === 'LIVE_SESSION' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>الجلسة التدريبية الحالية: مسار الذكاء الاصطناعي وبايثون (مجموعة A)</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">معمل بدر 1 • 6 أجهزة متصلة بالشبكة المحلية</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleLockAllWorkstations(true)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>قفل جميع الأجهزة</span>
                </button>
                <button
                  onClick={() => handleLockAllWorkstations(false)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>فتح جميع الأجهزة</span>
                </button>
              </div>
            </div>

            {/* Workstations Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {workstations.map((ws) => (
                <div 
                  key={ws.id}
                  className={`p-3.5 rounded-2xl border transition-all text-center space-y-2 ${
                    ws.locked 
                      ? 'bg-rose-950/20 border-rose-500/30' 
                      : 'bg-slate-900/80 border-slate-800 hover:border-indigo-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-mono font-bold text-amber-300">{ws.id}</span>
                    {ws.locked ? <Lock className="w-3 h-3 text-rose-400" /> : <Monitor className="w-3 h-3 text-emerald-400" />}
                  </div>

                  <div className="w-10 h-10 mx-auto rounded-xl bg-slate-800 flex items-center justify-center text-slate-200">
                    <Monitor className="w-5 h-5" />
                  </div>

                  <div>
                    <div className="text-xs font-bold text-white truncate">{ws.student}</div>
                    <div className="text-[10px] text-slate-400">تقدم المهمة: <span className="font-bold text-emerald-400">{ws.taskProgress}</span></div>
                  </div>

                  <button
                    onClick={() => {
                      setWorkstations(prev => prev.map(w => w.id === ws.id ? { ...w, locked: !w.locked } : w));
                      showToast(`تم تبديل حالة ${ws.id}`);
                    }}
                    className="w-full py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold cursor-pointer"
                  >
                    {ws.locked ? 'إلغاء القفل' : 'قفل الشاشة'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMMUNITY TAB FOR TRAINER */}
        {activeTab === 'COMMUNITY' && (
          <CommunityFeedView currentRole="TRAINER" currentUserName={trainerName} />
        )}

        {/* ========================================================================= */}
        {/* TAB 2: ATTENDANCE ROSTER & GROUPS */}
        {/* ========================================================================= */}
        {activeTab === 'ATTENDANCE_ROSTER' && (
          <div className="space-y-6">
            <TrainerGroupsRostersTab />

            <div className="space-y-4 pt-4 border-t border-slate-800">
              <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white">سجل التحضير والحضور التفاعلي المباشر (QR Code)</h3>
                  <p className="text-xs text-slate-400 mt-1">تسجيل فوري بضغطة زر وتحديث مباشر لسجلات ولي الأمر والمركز</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => showToast('📷 جاري تهيئة كاميرا الماسح الضوئي الذكي...')}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>ماسح الكاميرا (QR)</span>
                  </button>
                  <button
                    onClick={handleMarkAllPresent}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تحضير الكل</span>
                  </button>
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold hidden sm:flex h-[36px] items-center">
                    النسبة: 83.3%
                  </span>
                </div>
              </div>
            </div>

            {/* QR Scanner Live View (Mock UI) */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-dashed border-indigo-500/30 flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden group">
              <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl border-4 border-indigo-500/50 flex items-center justify-center mb-4 relative shadow-[0_0_30px_rgba(99,102,241,0.2)]">
                <div className="absolute w-full h-1 bg-emerald-400 shadow-[0_0_10px_#34d399] animate-[scan_2s_ease-in-out_infinite]" style={{ top: '50%' }}></div>
                <QrCode size={40} className="text-indigo-400/50" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1">وجه كاميرا الجهاز نحو بطاقة الطالب</h4>
              <p className="text-xs text-slate-400">سيتم تسجيل الحضور تلقائياً وإصدار صوت تأكيد (Beep)</p>
            </div>

            <div className="space-y-2 mt-4">
              {attendanceList.map((st) => (
                <div key={st.code} className="p-3 bg-slate-900/80 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 font-mono font-bold text-xs flex items-center justify-center">
                      {st.code}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{st.name}</div>
                      <div className="text-[11px] text-slate-400">الجهاز: {st.pc} • وقت الوصول: {st.time}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { key: 'PRESENT', label: 'حاضر ✓', color: 'bg-emerald-600 text-white' },
                      { key: 'LATE', label: 'متأخر ⏱️', color: 'bg-amber-600 text-white' },
                      { key: 'ABSENT', label: 'غائب ✖', color: 'bg-rose-600 text-white' },
                      { key: 'EXCUSED', label: 'معذور 📝', color: 'bg-slate-700 text-slate-200' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        onClick={() => handleToggleAttendance(st.code, opt.key)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          st.status === opt.key ? opt.color : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: POINTS & XP AWARDING */}
        {/* ========================================================================= */}
        {activeTab === 'POINTS_AWARDER' && (
          <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4 max-w-xl mx-auto shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-black text-white">إسناد نقاط التميز والـ XP الفوري</h3>
              </div>
              <span className="text-[10px] text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/30 font-bold">
                محرك التلعيب Gamification
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">اختر الطالب المستحق:</label>
              <select
                value={selectedStudentForPoints}
                onChange={(e) => setSelectedStudentForPoints(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-bold focus:outline-none focus:border-amber-500"
              >
                {attendanceList.map(s => (
                  <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[10, 25, 50, 100, 200, 500].map(pts => (
                <button
                  key={pts}
                  onClick={() => handleAwardPoints(pts)}
                  className="py-3.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-2xl font-black text-xs cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-xs"
                >
                  +{pts} نقطة ⭐
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: EXAMS & ASSESSMENTS */}
        {/* ========================================================================= */}
        {activeTab === 'EXAMS_ASSESSMENTS' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">التقييمات والاختبارات التفاعلية</h3>
                <p className="text-xs text-slate-400">إطلاق مسابقات Kahoot التنافسية وتوليد بنك الأسئلة</p>
              </div>
              <button 
                onClick={() => { confetti({ particleCount: 90, spread: 70 }); showToast('🚀 تم إطلاق تحدي السرعة لشاشات الطلاب!'); }}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Zap className="w-4 h-4 text-amber-300" />
                <span>إطلاق مسابقة السرعة الحية</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-white">تحدي الخوارزميات (Quiz #04)</span>
                  <span className="text-emerald-400 font-mono">10 أسئلة</span>
                </div>
                <p className="text-[11px] text-slate-400">يشمل أسئلة البحث الثنائي والـ Recursion ومفاهيم التعقيد الزمني.</p>
                <div className="flex items-center gap-2 pt-1">
                  <button onClick={() => showToast('تم بدء الاختبار للطلاب')} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer">
                    بدء الاختبار
                  </button>
                  <button onClick={() => showToast('تم تصدير بنك الأسئلة PDF')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer">
                    تصدير PDF
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-white">اختبار مصطلحات معمل اللغات (Lab Exam)</span>
                  <span className="text-cyan-400 font-mono">15 سؤال صوتي</span>
                </div>
                <p className="text-[11px] text-slate-400">تقييم نطق واستيعاب المصطلحات التقنية الإنجليزية بالذكاء الاصطناعي.</p>
                <div className="flex items-center gap-2 pt-1">
                  <button onClick={() => showToast('تم إرسال الأسئلة الصوتية للمعمل')} className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold cursor-pointer">
                    بدء الاختبار الصوتي
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: TRAINER LANGUAGE LAB */}
        {/* ========================================================================= */}
        {activeTab === 'LANGUAGE_LAB' && (
          <div className="space-y-4">
            {!isLanguageSpecialist && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-200">
                <div className="flex items-center gap-2">
                  <Headphones className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>
                    <strong>تنبيه الصلاحية:</strong> تخصصك الأكاديمي الحالي هو ({trainer.specializationArabic}). معمل اللغات مخصص لمدربي اللغات والصوتيات، ويُعرض هنا بوضع المعاينة والربط المباشر.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('LIVE_SESSION')}
                  className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-xl font-bold transition-colors cursor-pointer shrink-0"
                >
                  العودة للحصة
                </button>
              </div>
            )}
            <TrainerLanguageLabView />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: AI CO-TRAINER */}
        {/* ========================================================================= */}
        {activeTab === 'AI_CO_TRAINER' && (
          <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4 max-w-2xl mx-auto shadow-md">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">مساعد التحضير وخطة الحصة الذكي (AI Co-Trainer)</h3>
                <p className="text-xs text-slate-400">توليد خطة درس نموذجية وتمارين معملية بالذكاء الاصطناعي</p>
              </div>
            </div>

            <form onSubmit={handleGeneratePlan} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">موضوع الحصة والهدف التدريبي:</label>
                <input
                  type="text"
                  value={lessonTopic}
                  onChange={(e) => setLessonTopic(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isGenerating ? 'جارٍ المعالجة بمحرك Gemini AI...' : 'توليد الخطة الذكية والتمارين 🚀'}</span>
              </button>
            </form>

            {generatedPlan && (
              <div className="p-4 bg-slate-950 rounded-2xl border border-amber-500/30 space-y-2 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                <div className="text-amber-400 font-bold">الخطة المقترحة:</div>
                <p>{generatedPlan}</p>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 7: HOMEWORK REVIEW QUEUE (AI GRADING CENTER) */}
        {/* ========================================================================= */}
        {activeTab === 'HOMEWORK_QUEUE' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Bot className="w-5 h-5 text-indigo-400" />
                  مركز تصحيح الواجبات الذكي (AI Grading)
                </h3>
                <p className="text-xs text-slate-400 mt-1">مراجعة أكواد وتسليمات الطلاب مع تقييمات مقترحة بالذكاء الاصطناعي</p>
              </div>
              <span className="px-3 py-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-2 shadow-inner">
                <AlertTriangle size={14} />
                1 بانتظار الاعتماد
              </span>
            </div>

            <div className="space-y-3">
              {homeworkSubmissions.map((sub) => (
                <div key={sub.id} className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[10px] text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800 font-bold">
                          {sub.studentCode}
                        </span>
                        <h4 className="text-sm font-black text-white">{sub.studentName}</h4>
                      </div>
                      <div className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
                        <FileText size={14} className="text-slate-400" />
                        {sub.task}
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-1.5">تاريخ التسليم: {sub.submittedAt}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-700 transition-colors">
                        <Monitor size={14} />
                        فتح الكود
                      </button>
                      
                      {sub.status === 'APPROVED' ? (
                        <span className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1">
                          <CheckCircle2 size={14} /> تم الاعتماد والرصد
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApproveHomework(sub.id)}
                          className="px-4 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-900/50"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>اعتماد الواجب ومنح الـ XP</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {sub.status !== 'APPROVED' && (
                    <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3">
                      <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold mb-2">
                        <Sparkles size={14} className="text-indigo-400" />
                        تحليل الذكاء الاصطناعي المقترح:
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/50">
                        الكود المرفق (`{sub.fileUrl}`) يحقق المطلوب بكفاءة. الخوارزمية صحيحة (O(log n)).
                        <br/>
                        <span className="text-emerald-400 font-bold block mt-1">التقييم المقترح: 10/10 الممتاز</span>
                        <span className="text-slate-400 block mt-1">ملاحظة للطالب: أداء ممتاز، يمكنك تحسين الكود بإضافة Type Hints.</span>
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 8: SMART LESSON PLANNER & AI COPILOT */}
        {/* ========================================================================= */}
        {(activeTab === 'SMART_LESSON_PLANNER' || activeTab === 'AI_CO_TRAINER') && (
          <TrainerSmartSyllabusAndCopilotTab />
        )}

        {/* ========================================================================= */}
        {/* TAB 9: TRAINER ATTESTATIONS & OFFICIAL CERTIFICATES */}
        {/* ========================================================================= */}
        {activeTab === 'ATTESTATIONS_CERTIFICATES' && (
          <div className="space-y-4">
            <TrainerAttestationsModal
              isOpen={true}
              onClose={() => setActiveTab('LIVE_SESSION')}
              trainerName={trainer.nameArabic}
              trainerCode={trainer.id}
              trainerTitle="خبير ومطور برمجيات معتمد"
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 10: SMART SCHEDULE */}
        {/* ========================================================================= */}
        {activeTab === 'SMART_SCHEDULE' && (
          <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white">الجدول الأسبوعي المعتمد وفحص التعارضات</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <div className="font-bold text-amber-400">السبت (10:00 ص - 12:00 م)</div>
                <div className="text-white">بايثون والذكاء الاصطناعي (مجموعة A)</div>
                <div className="text-slate-400 text-[10px]">معمل بدر 1 • لا توجد تعارضات ✓</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <div className="font-bold text-amber-400">الإثنين (04:00 م - 06:00 م)</div>
                <div className="text-white">تطوير الويب وقواعد البيانات (مجموعة B)</div>
                <div className="text-slate-400 text-[10px]">معمل النجاح الرئيسي • لا توجد تعارضات ✓</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <div className="font-bold text-amber-400">الأربعاء (06:00 م - 08:00 م)</div>
                <div className="text-white">معمل اللغات والمصطلحات التقنية</div>
                <div className="text-slate-400 text-[10px]">معمل اللغات الذكي • لا توجد تعارضات ✓</div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 9: TRAINER WALL & CERTS */}
        {/* ========================================================================= */}
        {activeTab === 'TRAINER_WALL' && (
          <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4 max-w-xl mx-auto text-center">
            <Award className="w-12 h-12 text-amber-400 mx-auto animate-bounce" />
            <h3 className="text-base font-black text-white">بطاقة الاعتماد والشهادات الرقمية للمدرب</h3>
            <p className="text-xs text-slate-400">معتمد من النجاح للتدريب والاستشارات ومسابقات الروبوت والبرمجة</p>
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs space-y-2 text-right">
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">الرقم التعريفي:</span>
                <span className="font-mono font-bold text-amber-300">{trainer.id}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">عدد المجموعات المكتملة:</span>
                <span className="font-bold text-white">24 فوج تخرج</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">نسبة رضا المتدربين:</span>
                <span className="font-bold text-emerald-400">98.8%</span>
              </div>
            </div>
            <button
              onClick={() => { window.print(); }}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-2 mx-auto shadow-md"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة بطاقة الاعتماد الرسمية</span>
            </button>
          </div>
        )}

      </div>

      {/* Theme Settings Modal */}
      <ThemeSettingsModal
        isOpen={isThemeOpen}
        onClose={() => setIsThemeOpen(false)}
      />

      {/* Podium Ceremony Modal */}
      <PodiumCeremonyModal 
        isOpen={isCeremonyOpen} 
        onClose={() => setIsCeremonyOpen(false)} 
      />

      {/* Projector Mode Modal */}
      <ProjectorModeModal
        isOpen={isProjectorOpen}
        onClose={() => setIsProjectorOpen(false)}
      />

      {/* Smart Audio Amplifier Panel */}
      <SmartAudioPanel
        isOpen={isAudioPanelOpen}
        onClose={() => setIsAudioPanelOpen(false)}
      />

      {/* Floating Live Chat Drawer Button */}
      <button 
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full flex items-center justify-center shadow-xl shadow-indigo-600/30 transition-transform hover:scale-110 z-50 cursor-pointer"
        title="محادثة الدعم الفني والإدارة"
        onClick={() => showToast('💬 جاري فتح درج المحادثة الفورية...')}
      >
        <MessageCircle size={24} />
        <span className="absolute top-0 right-0 w-4 h-4 bg-rose-500 border-2 border-slate-900 rounded-full animate-pulse"></span>
      </button>
    </div>
  );
};
