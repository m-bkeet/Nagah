import React, { useState } from 'react';
import { 
  Users, 
  Sparkles, 
  Award, 
  CalendarCheck, 
  TrendingUp, 
  FileText, 
  Download, 
  MessageSquare, 
  CheckCircle2, 
  Clock, 
  ShieldCheck,
  CreditCard,
  DollarSign,
  LogOut,
  Palette,
  Headphones,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Send,
  Printer,
  Zap,
  PhoneCall,
  UserCheck,
  Layers
} from 'lucide-react';
import { useLanguage } from '../../core/i18n/LanguageContext';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { Tooltip } from '../../components/ui/Tooltip';
import { ThemeSettingsModal } from '../../components/ThemeSettingsModal';
import { CommunityFeedView } from '../community/CommunityFeedView';
import { useToast } from '../../core/notifications/ToastContext';

interface ParentFamilyHubProps {
  onExit?: () => void;
}

type ParentTab = 'OVERVIEW' | 'COMMUNITY' | 'AI_REPORT' | 'HOMEWORK_RUBRIC' | 'LANGUAGE_LAB' | 'FINANCE' | 'ATTENDANCE_COMM';

export const ParentFamilyHub: React.FC<ParentFamilyHubProps> = ({ onExit }) => {
  const { t, isRTL, dir } = useLanguage();
  const { success, celebrate } = useToast();
  const [activeTab, setActiveTab] = useState<ParentTab>('OVERVIEW');
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [accessKey] = useState('NAGAH-PAR-7789');
  
  // Direct Messaging State
  const [messageInput, setMessageInput] = useState('');
  const [messageSentNotice, setMessageSentNotice] = useState<string | null>(null);

  // Sibling Switcher State
  const SIBLINGS = [
    {
      code: 'A001',
      nameArabic: 'أحمد محمود العطار',
      nameEnglish: 'Ahmed Mahmoud El-Attar',
      gradeArabic: 'الأول الإعدادي',
      gradeEnglish: 'Grade 7 (Middle School)',
      trackArabic: 'الذكاء الاصطناعي وبايثون',
      trackEnglish: 'Python & AI Track',
      branchArabic: 'فرع النجاح',
      branchEnglish: 'Nagah Main Branch',
      attendanceRate: '98%',
      totalPoints: 1450,
      rank: '#2 على المجموعة',
      rankEn: 'Rank #2 in Group',
      financialBalance: 0,
      monthlyFee: '450 ج.م',
      lastSessionArabic: 'اليوم 10:00 ص (حاضر في الموعد)',
      lastSessionEnglish: 'Today 10:00 AM (On Time)',
      assignedPc: 'PC-BADR-01',
      earlyWarning: {
        status: 'SAFE',
        labelAr: 'مستوى آمن (مؤشرات ممتازة)',
        labelEn: 'Stable & Excelling',
        color: 'emerald',
      },
      homeworkList: [
        {
          id: 'HW-101',
          title: 'بناء خوارزمية البحث الثنائي Binary Search بالبايثون',
          status: 'GRADED',
          score: '96/100',
          rubric: [
            { criteria: 'صحة المنطق والخوارزمية', max: 40, earned: 38 },
            { criteria: 'تنظيم وتوثيق الكود', max: 30, earned: 30 },
            { criteria: 'اختبار الحالات الشاذة Edge Cases', max: 30, earned: 28 },
          ],
          trainerFeedback: 'تنفيذ رائع جداً، وتم حل التحدي بكفاءة زمنية O(log n).'
        },
        {
          id: 'HW-102',
          title: 'تطبيق عملي على الدوال Recursion مع Fibonacci',
          status: 'GRADED',
          score: '92/100',
          rubric: [
            { criteria: 'الشرط الحدي Base Case', max: 40, earned: 40 },
            { criteria: 'إدارة الذاكرة والتكرار', max: 30, earned: 26 },
            { criteria: 'نظافة الكود', max: 30, earned: 26 },
          ],
          trainerFeedback: 'أداء ممتاز، نحثه على استخدام Memoization في الخطوة القادمة.'
        }
      ],
      aiReport: {
        dateArabic: 'فبراير 2026',
        dateEnglish: 'February 2026',
        overallSummaryArabic: 'أظهر أحمد تطوراً استثنائياً هذا الشهر في التفكير الخوارزمي وبناء نماذج الذكاء الاصطناعي. تميز بالسرعة في إنجاز تحديات بايثون ونطق المصطلحات التقنية في معمل اللغات.',
        overallSummaryEnglish: 'Ahmed demonstrated exceptional progress this month in algorithmic thinking and AI model building. He excelled in Python speed challenges and pronunciation accuracy in the Language Lab.',
        strengthsArabic: [
          'إتقان الدوال وهياكل البيانات بنسبة 94%',
          'التفاعل الإيجابي والمساعدة المستمرة لزملائه في المعمل',
          'الالتزام بالحضور بدون أي غياب مسجل'
        ],
        strengthsEnglish: [
          '94% mastery in data structures and functions',
          'Positive collaboration and peer assistance in lab',
          '100% punctual attendance without unexcused absence'
        ],
        recommendationsArabic: [
          'تشجيعه على مواصلة تدريبات معمل اللغات الصوتية 10 دقائق يومياً في المنزل',
          'البدء في تجهيز فكرة مشروع نهاية المسار (تطبيق الذكاء الاصطناعي)'
        ],
        recommendationsEnglish: [
          'Encourage 10 min daily voice practice in the Language Lab at home',
          'Prepare the capstone AI project concept for end of track'
        ],
        trainerNotesArabic: 'أحمد من الطلاب الموهوبين ونرشحه للانضمام إلى مسابقة الروبوت والبرمجة الوطنية القادمة.',
        trainerNotesEnglish: 'Ahmed is a standout talent and is nominated for the upcoming National AI & Robotics Championship.'
      },
      languageLab: {
        cefrLevel: 'B1 (Upper Intermediate)',
        overallScore: '88%',
        speaking: '84%',
        listening: '89%',
        vocabulary: '92%',
        pronunciation: '86%',
        lastAudioFeedback: 'نطق ممتاز للمصطلحات: Algorithm, Asynchronous, Inheritance.'
      },
      invoices: [
        { id: 'INV-2026-02', month: 'فبراير 2026', amount: '450 ج.م', status: 'PAID', date: '2026-02-01' },
        { id: 'INV-2026-01', month: 'يناير 2026', amount: '450 ج.م', status: 'PAID', date: '2026-01-02' },
        { id: 'INV-2025-12', month: 'ديسمبر 2025', amount: '450 ج.م', status: 'PAID', date: '2025-12-01' },
      ],
      attendanceTimeline: [
        { date: '2026-02-27', topic: 'تحديات بايثون المتقدمة', status: 'ON_TIME', time: '10:00 ص' },
        { date: '2026-02-20', topic: 'هياكل البيانات والـ Stacks', status: 'ON_TIME', time: '10:00 ص' },
        { date: '2026-02-13', topic: 'الذكاء الاصطناعي مع نماذج Gemini', status: 'ON_TIME', time: '10:05 ص' },
        { date: '2026-02-06', topic: 'مقدمة معمل اللغات التقني', status: 'ON_TIME', time: '10:00 ص' },
      ]
    },
    {
      code: 'A002',
      nameArabic: 'رفيف محمد رمضان بخيت',
      nameEnglish: 'Rafeef Mohamed Ramadan',
      gradeArabic: 'الخامس الابتدائي',
      gradeEnglish: 'Grade 5 (Primary)',
      trackArabic: 'سكراتش وتطوير الألعاب التفاعلية',
      trackEnglish: 'Scratch & Game Development',
      branchArabic: 'فرع النجاح',
      branchEnglish: 'Nagah Main Branch',
      attendanceRate: '100%',
      totalPoints: 1620,
      rank: '#1 على المجموعة 🏆',
      rankEn: 'Rank #1 in Group 🏆',
      financialBalance: 0,
      monthlyFee: '400 ج.م',
      lastSessionArabic: 'اليوم 01:00 م (حاضرة في الموعد)',
      lastSessionEnglish: 'Today 01:00 PM (On Time)',
      assignedPc: 'PC-NAGAH-04',
      earlyWarning: {
        status: 'SAFE',
        labelAr: 'مستوى متفوق ومتميز',
        labelEn: 'Outstanding & Leader',
        color: 'emerald',
      },
      homeworkList: [
        {
          id: 'HW-201',
          title: 'تصميم لعبة المتاهة التفاعلية في Scratch',
          status: 'GRADED',
          score: '100/100',
          rubric: [
            { criteria: 'التحكم بالشخصية والمستشعرات', max: 40, earned: 40 },
            { criteria: 'المؤثرات الصوتية والرسومية', max: 30, earned: 30 },
            { criteria: 'حساب النقاط ومستويات الفوز', max: 30, earned: 30 },
          ],
          trainerFeedback: 'إبداع فائق واختيار مبهج للمؤثرات وتنسيق الكود!'
        }
      ],
      aiReport: {
        dateArabic: 'فبراير 2026',
        dateEnglish: 'February 2026',
        overallSummaryArabic: 'رفيف تظهر حماساً وإبداعاً لا محدوداً في تصميم الألعاب وبرمجة القصص التفاعلية، وتتصدر المجموعة في نقاط التميز.',
        overallSummaryEnglish: 'Rafeef shows immense passion and creativity in interactive storytelling and game coding, leading her cohort in XP.',
        strengthsArabic: ['سرعة البديهة في حل الألغاز المنطقية', 'إتقان مستشعرات الحركة والشرطيات'],
        strengthsEnglish: ['Fast logical deduction', 'Mastery of Scratch sensing & broadcast blocks'],
        recommendationsArabic: ['البدء في استكشاف كتل بايثون المصورة لمرحلة الانتقال القادمة'],
        recommendationsEnglish: ['Introduce beginner block-to-Python transitions'],
        trainerNotesArabic: 'طالبة نموذجية ومبدعة ولها مستقبل باهر في عالم البرمجة.',
        trainerNotesEnglish: 'Model student with huge future potential in software design.'
      },
      languageLab: {
        cefrLevel: 'A2 (Elementary)',
        overallScore: '94%',
        speaking: '92%',
        listening: '96%',
        vocabulary: '95%',
        pronunciation: '93%',
        lastAudioFeedback: 'نطق ممتاز للكلمات: Variable, Loop, Sprite, Coordinate.'
      },
      invoices: [
        { id: 'INV-2026-02-R', month: 'فبراير 2026', amount: '400 ج.م', status: 'PAID', date: '2026-02-01' },
      ],
      attendanceTimeline: [
        { date: '2026-02-27', topic: 'المؤثرات الصوتية في سكراتش', status: 'ON_TIME', time: '01:00 م' },
        { date: '2026-02-20', topic: 'برمجة البث والرسائل Broadcast', status: 'ON_TIME', time: '01:00 م' },
      ]
    }
  ];

  const [selectedStudentIndex, setSelectedStudentIndex] = useState(() => {
    const code = localStorage.getItem('nagah_selected_student_code');
    if (code) {
      const idx = SIBLINGS.findIndex(s => s.code === code);
      if (idx !== -1) return idx;
    }
    return 0;
  });
  const student = SIBLINGS[selectedStudentIndex];

  const handleSendMessage = () => {
    if (!messageInput.trim()) return;
    celebrate('✅ تم إرسال رسالتك مباشرة لمدرب الطالب، وسيرد عليك عبر رسائل البوابة وواتساب خلال ساعات الدوام! 💬');
    setMessageSentNotice('✅ تم إرسال رسالتك مباشرة لمدرب الطالب، وسيرد عليك عبر رسائل البوابة وواتساب خلال ساعات الدوام.');
    setMessageInput('');
    setTimeout(() => setMessageSentNotice(null), 5000);
  };

  const studentName = isRTL ? student.nameArabic : student.nameEnglish;
  const gradeText = isRTL ? student.gradeArabic : student.gradeEnglish;
  const trackText = isRTL ? student.trackArabic : student.trackEnglish;

  return (
    <div className="space-y-4 max-w-5xl mx-auto font-sans pb-16" dir={dir}>
      
      {/* Top Header Card */}
      <div className="bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-black text-slate-100">
                {t('parent.hub_title', 'بوابة الأسرة وولي الأمر')}
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-md border border-emerald-500/30">
                PIN: {accessKey}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              {t('parent.hub_desc', 'متابعة حية وشاملة للأداء الأكاديمي والمالي والسلوكي للطالب')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Sibling Switcher if more than 1 student */}
          {SIBLINGS.length > 1 && (
            <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold px-1.5 hidden sm:inline">الأبناء:</span>
              {SIBLINGS.map((s, idx) => (
                <button
                  key={s.code}
                  onClick={() => setSelectedStudentIndex(idx)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedStudentIndex === idx
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {isRTL ? s.nameArabic.split(' ')[0] : s.nameEnglish.split(' ')[0]} ({s.code})
                </button>
              ))}
            </div>
          )}

          {/* Theme Selector */}
          <Tooltip content={t('action.theme', 'نظام الألوان والمظهر')}>
            <button
              onClick={() => setIsThemeOpen(true)}
              className="p-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-colors cursor-pointer shadow-xs"
            >
              <Palette className="w-4 h-4" />
            </button>
          </Tooltip>

          <LanguageToggle variant="compact" />

          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-700 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isRTL ? 'طباعة التقرير PDF' : 'Print PDF'}</span>
          </button>

          {onExit && (
            <Tooltip content={t('action.logout', 'تسجيل الخروج')}>
              <button
                onClick={onExit}
                className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors cursor-pointer shadow-xs"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Student Profile Quick Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl border border-indigo-500/30 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 font-black text-xl flex items-center justify-center shadow-lg shrink-0">
              {student.code}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">{studentName}</h2>
                <span className="font-mono text-xs bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-md font-bold">
                  {student.code}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">{gradeText} • {trackText}</p>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-amber-300 font-bold">
                <span>{isRTL ? student.rank : student.rankEn}</span>
                <span>•</span>
                <span className="text-slate-400">الجهاز المعملي: {student.assignedPc}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-950/60 border border-slate-800 px-3.5 py-2 rounded-xl text-center backdrop-blur-xs">
              <span className="text-[10px] text-slate-400 block">{t('student.points', 'نقاط التميز')}</span>
              <strong className="text-sm font-black text-amber-400">{student.totalPoints} XP</strong>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 px-3.5 py-2 rounded-xl text-center backdrop-blur-xs">
              <span className="text-[10px] text-slate-400 block">{t('student.attendance', 'نسبة الحضور')}</span>
              <strong className="text-sm font-black text-emerald-400">{student.attendanceRate}</strong>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 px-3.5 py-2 rounded-xl text-center backdrop-blur-xs">
              <span className="text-[10px] text-slate-400 block">{t('parent.balance', 'الرصيد المالي')}</span>
              <strong className="text-sm font-black text-emerald-300">{t('parent.paid_full', 'مسدد')}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar (Responsive & Mobile-First) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 shadow-sm">
        {[
          { id: 'OVERVIEW', label: isRTL ? 'نظرة شاملة' : 'Overview', icon: Users },
          { id: 'COMMUNITY', label: isRTL ? 'جدار المجتمع والمشاريع' : 'Community Wall', icon: Sparkles },
          { id: 'AI_REPORT', label: isRTL ? 'تقرير الذكاء الاصطناعي' : 'AI Report', icon: FileText },
          { id: 'HOMEWORK_RUBRIC', label: isRTL ? 'الواجبات والتسليمات' : 'Homework & Rubric', icon: FileText },
          { id: 'LANGUAGE_LAB', label: isRTL ? 'معمل اللغات' : 'Language Lab', icon: Headphones },
          { id: 'FINANCE', label: isRTL ? 'المالية والفواتير' : 'Finance', icon: CreditCard },
          { id: 'ATTENDANCE_COMM', label: isRTL ? 'الحضور والتواصل' : 'Attendance & Chat', icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ParentTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW */}
      {/* ========================================================================= */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-4">
          {/* Early Warning Status Alert Box */}
          <div className="p-4 bg-slate-900/90 rounded-2xl border border-emerald-500/40 text-xs leading-relaxed text-slate-200 space-y-2 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 font-bold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>{isRTL ? 'حالة الطالب في نظام الإنذار المبكر (Early Warning Status):' : 'Early Warning AI Status:'}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                {isRTL ? student.earlyWarning.labelAr : student.earlyWarning.labelEn}
              </span>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              {isRTL 
                ? `يقوم محرك الذكاء الاصطناعي بمراقبة دورية لدرجات التقييم وسرعة حل التحديات والحضور. الطالب يحقق نسبة التزام ${student.attendanceRate} ويتقدم بثقة نحو إتمام المستوى.`
                : `AI algorithms continuously track attendance, quiz scores, and lab workstation activity. Student maintains ${student.attendanceRate} attendance and is on track for module graduation.`}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Quick Session Status */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>آخر جلسة معملية:</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-xs space-y-1">
                <div className="font-bold text-white">{isRTL ? student.lastSessionArabic : student.lastSessionEnglish}</div>
                <div className="text-[11px] text-slate-400">الجهاز المعملي المخصص: <span className="font-mono text-amber-300">{student.assignedPc}</span></div>
                <div className="text-[11px] text-emerald-400 font-bold">✓ تم التحقق بالبصمة البيومترية / كود الطالب</div>
              </div>
            </div>

            {/* Quick Financial Overview */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>الاشتراك الشهري والحسابات:</span>
                </div>
                <span className="text-emerald-400 font-black">مسدد بالكامل ✓</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">قيمة الاشتراك الشهري:</span>
                  <span className="font-bold text-white">{student.monthlyFee}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">الرصيد المتبقي المطلوب:</span>
                  <span className="font-bold text-emerald-400">0.00 ج.م</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMMUNITY FEED FOR PARENTS */}
      {activeTab === 'COMMUNITY' && (
        <CommunityFeedView currentRole="PARENT" currentUserName={`ولي أمر ${studentName}`} />
      )}

      {/* ========================================================================= */}
      {/* TAB 2: AI REPORT */}
      {/* ========================================================================= */}
      {activeTab === 'AI_REPORT' && (
        <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-2xl border border-slate-700/80 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-100">
                  {t('parent.ai_report', 'تقرير الذكاء الاصطناعي للأداء الشهري')}
                </h2>
                <span className="text-[10px] text-slate-400">
                  {isRTL ? student.aiReport.dateArabic : student.aiReport.dateEnglish}
                </span>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
              {isRTL ? 'مستوى التقدير: ممتاز (A+)' : 'Rating: Excellent (A+)'}
            </span>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800 text-xs leading-relaxed text-slate-200 space-y-1.5">
            <strong className="text-slate-100 block font-bold">
              {isRTL ? 'ملخص الأداء العام:' : 'Executive Performance Summary:'}
            </strong>
            <p>{isRTL ? student.aiReport.overallSummaryArabic : student.aiReport.overallSummaryEnglish}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-emerald-950/20 rounded-xl border border-emerald-500/30 space-y-2">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-400" />
                {t('parent.strengths', 'أبرز نقاط القوة والإنجاز:')}
              </span>
              <ul className="text-xs text-emerald-200/90 space-y-1.5 list-disc list-inside">
                {(isRTL ? student.aiReport.strengthsArabic : student.aiReport.strengthsEnglish).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-amber-950/20 rounded-xl border border-amber-500/30 space-y-2">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                {t('parent.recommendations', 'توصيات مقترحة للمنزل:')}
              </span>
              <ul className="text-xs text-amber-200/90 space-y-1.5 list-disc list-inside">
                {(isRTL ? student.aiReport.recommendationsArabic : student.aiReport.recommendationsEnglish).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-3.5 bg-indigo-950/30 rounded-xl border border-indigo-500/30 text-xs text-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong>{t('parent.trainer_notes', 'ملاحظة المدرب:')}</strong>{' '}
              {isRTL ? student.aiReport.trainerNotesArabic : student.aiReport.trainerNotesEnglish}
            </span>
            <button
              onClick={() => setActiveTab('ATTENDANCE_COMM')}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 transition-colors shadow-xs"
            >
              {isRTL ? 'مراسلة المدرب' : 'Message Trainer'}
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: HOMEWORK & RUBRICS */}
      {/* ========================================================================= */}
      {activeTab === 'HOMEWORK_RUBRIC' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white">الواجبات والتسليمات المعتمدة</h3>
              <p className="text-xs text-slate-400">معايير التقييم التفصيلية (Rubrics) والملاحظات الذكية لكل تكليف</p>
            </div>
            <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-bold">
              {student.homeworkList.length} تكليفات معتمدة
            </span>
          </div>

          <div className="space-y-3">
            {student.homeworkList.map((hw) => (
              <div key={hw.id} className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800">
                      {hw.id}
                    </span>
                    <h4 className="text-sm font-bold text-white mt-1">{hw.title}</h4>
                  </div>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl font-mono font-bold text-xs">
                    {hw.score}
                  </span>
                </div>

                {/* Rubric Breakdown */}
                <div className="space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-[11px] font-bold text-slate-400">معايير التقييم (Rubric):</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {hw.rubric.map((r, i) => (
                      <div key={i} className="p-2 bg-slate-900 rounded-lg border border-slate-800 text-xs flex items-center justify-between">
                        <span className="text-slate-300 text-[11px]">{r.criteria}</span>
                        <span className="font-bold text-amber-400">{r.earned}/{r.max}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-slate-300 bg-indigo-950/20 p-2.5 rounded-lg border border-indigo-500/20">
                  💬 <strong>ملاحظة التقييم:</strong> {hw.trainerFeedback}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: LANGUAGE LAB */}
      {/* ========================================================================= */}
      {activeTab === 'LANGUAGE_LAB' && (
        <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-2xl border border-cyan-500/30 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-100">
                  {isRTL ? 'تقرير معمل اللغات الذكي (Language Lab Insights)' : 'Smart Language Lab Progress Report'}
                </h2>
                <span className="text-[10px] text-cyan-300">
                  {isRTL ? `المستوى المرجعي: ${student.languageLab.cefrLevel}` : `CEFR Level: ${student.languageLab.cefrLevel}`}
                </span>
              </div>
            </div>
            <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/30">
              المعدل العام: {student.languageLab.overallScore}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-[10px] block font-bold">التحدث Speaking</span>
              <span className="text-amber-400 font-bold text-sm">{student.languageLab.speaking}</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-[10px] block font-bold">الاستماع Listening</span>
              <span className="text-cyan-400 font-bold text-sm">{student.languageLab.listening}</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-[10px] block font-bold">مصطلحات البرمجة</span>
              <span className="text-emerald-400 font-bold text-sm">{student.languageLab.vocabulary}</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-[10px] block font-bold">النطق Pronunciation</span>
              <span className="text-purple-300 font-bold text-sm">{student.languageLab.pronunciation}</span>
            </div>
          </div>

          <div className="p-3 bg-cyan-950/30 rounded-xl border border-cyan-500/20 text-xs text-cyan-200 space-y-1">
            <div className="font-bold">🎤 تقييم الصوت الأخير:</div>
            <p>{student.languageLab.lastAudioFeedback}</p>
          </div>

          <p className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            💡 <strong>توصية ولي الأمر:</strong> يظهر الطالب تفوقاً كبيراً في استيعاب المصطلحات البرمجية بالإنجليزية، ويستحسن تشجيعه على ممارسة تمارين الصوت والتحدث 10 دقائق يومياً في المنزل عبر التطبيق.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: FINANCE & INVOICES */}
      {/* ========================================================================= */}
      {activeTab === 'FINANCE' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white">السجل المالي وإيصالات السداد</h3>
              <p className="text-xs text-slate-400">إيصالات الدفع الرسمية وإمكانية التواصل المباشر مع الحسابات</p>
            </div>
            <a
              href="https://wa.me/201000000000"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>تواصل مع المالية عبر واتساب</span>
            </a>
          </div>

          <div className="space-y-2">
            {student.invoices.map((inv) => (
              <div key={inv.id} className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">{inv.month}</span>
                      <span className="font-mono text-[10px] text-slate-400">({inv.id})</span>
                    </div>
                    <span className="text-[11px] text-slate-400">تاريخ السداد: {inv.date}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="font-mono font-bold text-white text-sm block">{inv.amount}</span>
                    <span className="text-[10px] text-emerald-400 font-bold">مدفوع بالكامل ✓</span>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                    title="تحميل الإيصال"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: ATTENDANCE & MESSAGING */}
      {/* ========================================================================= */}
      {activeTab === 'ATTENDANCE_COMM' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Timeline */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-400" />
                <span>سجل الحضور للجلسات الأخيرة:</span>
              </h3>
              <div className="space-y-2">
                {student.attendanceTimeline.map((item, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-white">{item.topic}</div>
                      <div className="text-[10px] text-slate-400">{item.date} • {item.time}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                      حاضر في الموعد ✓
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Message Composer */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2 mb-1">
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                  <span>إرسال استفسار مباشر للمدرب:</span>
                </h3>
                <p className="text-[11px] text-slate-400 mb-3">
                  تصل رسالتك مباشرة لمدرب المسار وسيقوم بالرد عبر المنصة والواتساب.
                </p>

                <textarea
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="اكتب استفسارك أو ملاحظتك لمدرب الطالب هنا..."
                  rows={4}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="space-y-2 pt-2">
                {messageSentNotice && (
                  <div className="p-2.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[11px] rounded-xl font-bold">
                    {messageSentNotice}
                  </div>
                )}
                <button
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim()}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>إرسال الرسالة الآن</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Theme Settings Modal */}
      <ThemeSettingsModal
        isOpen={isThemeOpen}
        onClose={() => setIsThemeOpen(false)}
      />
    </div>
  );
};
