import React, { useState } from 'react';
import { 
  Calendar, 
  Sparkles, 
  BookOpen, 
  FileText, 
  CheckCircle2, 
  HelpCircle, 
  Send, 
  Download, 
  Printer, 
  Layers, 
  Globe, 
  Laptop, 
  Award, 
  Clock, 
  Bell, 
  Link as LinkIcon, 
  Upload, 
  ExternalLink,
  Presentation,
  Play,
  ChevronRight,
  ChevronLeft,
  X,
  Zap,
  Bot
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useToast } from '../../../core/notifications/ToastContext';

interface LessonPlanSession {
  hourNumber: number;
  weekNumber: number;
  dateStr: string;
  topicTitle: string;
  theoreticalGoal: string;
  practicalLabExercise: string; // Computer & Network exercises
  evaluationType: string;
}

interface PresentationSlide {
  id: number;
  title: string;
  theoryContent: string;
  practicalTask: string;
  codeSnippet?: string;
  slideType: 'INTRO' | 'THEORY' | 'PRACTICAL_LAB' | 'NETWORK' | 'SUMMARY';
}

interface QuizQuestion {
  id: number;
  type: 'FILL_BLANK' | 'TRUE_FALSE';
  questionText: string;
  correctAnswer: string;
  options?: string[];
}

export const TrainerSmartSyllabusAndCopilotTab: React.FC = () => {
  const { celebrate, success, info } = useToast();

  // Active Sub-Tab
  const [activeSubTab, setActiveSubTab] = useState<'MONTHLY_PLANNER' | 'SLIDE_COPILOT' | 'MINISTRY_SYNC' | 'PAPER_EXAMS'>('MONTHLY_PLANNER');

  // 1. Monthly Lesson Planner State (8 Hours / Month Standard)
  const [selectedCourse, setSelectedCourse] = useState('البرمجة بلغة بايثون والذكاء الاصطناعي');
  const [selectedMonth, setSelectedMonth] = useState('سبتمبر 2026');
  const [lessonDays, setLessonDays] = useState('السبت والإثنين (ساعة لكل محاضرة - ساعتان أسبوعياً)');
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const [monthlySessions, setMonthlySessions] = useState<LessonPlanSession[]>([
    {
      hourNumber: 1,
      weekNumber: 1,
      dateStr: '2026-09-01',
      topicTitle: 'مقدمة في المعالجات وذاكرة النظام وهياكل بايثون',
      theoreticalGoal: 'فهم معمارية الأجهزة والفرق بين RAM و Storage واستيعاب المتغيرات.',
      practicalLabExercise: 'فتح بيئة IDE وتطبيق أول برنامج بايثون لطباعة المتغيرات وشاشات الإدخال.',
      evaluationType: 'تقييم تشخيصي سريع (5 أسئلة)'
    },
    {
      hourNumber: 2,
      weekNumber: 1,
      dateStr: '2026-09-03',
      topicTitle: 'الشروط البرمجية واتخاذ القرار (If - Else Statements)',
      theoreticalGoal: 'استيعاب المنطق الرياضي ومعاملات المقارنة والأنماط الشرطية المركبة.',
      practicalLabExercise: 'تطوير حاسبة ذكية تفاعلية وتطبيق برمجية اختبار الأعمار والدرجات.',
      evaluationType: 'تحدي عملي على أجهزة المعمل'
    },
    {
      hourNumber: 3,
      weekNumber: 2,
      dateStr: '2026-09-08',
      topicTitle: 'الحلقات التكرارية (For Loops & While Loops)',
      theoreticalGoal: 'فهم أتمتة العمليات التكرارية والاستدعاء الذاتي والتنقل بالصفوف.',
      practicalLabExercise: 'طباعة جداول الضرب وتكرار الجمل وإدارة مصطلحات الشبكة.',
      evaluationType: 'واجب أسبوعي رقم 1'
    },
    {
      hourNumber: 4,
      weekNumber: 2,
      dateStr: '2026-09-10',
      topicTitle: 'هياكل البيانات: القوائم والصفوف (Lists & Tuples)',
      theoreticalGoal: 'التمثيل البياني للمصفوفات وإدارة البيانات المتعددة في الذاكرة.',
      practicalLabExercise: 'بناء برنامج إدارة كشف المتدربين والبحث في مصفوفة الطلاب.',
      evaluationType: 'اختبار ورقي قصير (نموذج أ/ب)'
    },
    {
      hourNumber: 5,
      weekNumber: 3,
      dateStr: '2026-09-15',
      topicTitle: 'الدوال البرمجية المعتمدة (Functions & Parameters)',
      theoreticalGoal: 'فهم تقنية إعادة استخدام الكود ودوال الإدخال والإخراج والمدخلات.',
      practicalLabExercise: 'إنشاء مكتبة دوال حاسوبية حسابية واستدعائها بدقة.',
      evaluationType: 'تحدي سرعتك الكودية'
    },
    {
      hourNumber: 6,
      weekNumber: 3,
      dateStr: '2026-09-17',
      topicTitle: 'التعامل مع شبكات الحاسب وتطبيقات الإنترنت (Sockets)',
      theoreticalGoal: 'فهم بروتوكولات IP و Port وكيفية اتصال الأجهزة عبر الشبكة المحلية.',
      practicalLabExercise: 'توصيل جهازين بالمعمل وبناء تطبيق شات شبكي بسيط بين جهازين بالمعمل.',
      evaluationType: 'تطبيق عملي شبكي حقيقي'
    },
    {
      hourNumber: 7,
      weekNumber: 4,
      dateStr: '2026-09-22',
      topicTitle: 'التعامل مع الملفات والنصوص (File I/O & Text Handling)',
      theoreticalGoal: 'استيعاب حفظ وحفظ وحذف البيانات في ملفات TXT و JSON دائمة.',
      practicalLabExercise: 'إنشاء برمجية حفظ سجلات الحضور وتصدير التقرير في ملف نصي.',
      evaluationType: 'تسليم المشروع الشهري'
    },
    {
      hourNumber: 8,
      weekNumber: 4,
      dateStr: '2026-09-24',
      topicTitle: 'المشروع الختامي الشامل والمراجعة الشهرية 8 ساعات',
      theoreticalGoal: 'مراجعة المخرجات الأكاديمية والمهارات المكتسبة طوال الـ 8 ساعات.',
      practicalLabExercise: 'عرض مشروعات الطلاب على الشاشة التفاعلية وتكريم المتميزين.',
      evaluationType: 'اختبار نهاية الشهر الشامل (ورقي + عملي)'
    }
  ]);

  // 2. AI Slide Copilot State
  const [academicPath, setAcademicPath] = useState<'EGYPTIAN' | 'LANGUAGES' | 'INTERNATIONAL' | 'GENERAL'>('EGYPTIAN');
  const [bookRawText, setBookRawText] = useState(`الدرس الثالث: بروتوكولات الشبكة والذكاء الاصطناعي
تعتبر بروتوكولات الشبكة مثل TCP/IP و HTTP الأساس الذي تعتمد عليه كافة المراسلات الإلكترونية عبر الإنترنت.
تتكون عنوان الشبكة (IP Address) من 4 خانات تفصل بينها نقاط، وتسمح بتمييز كل جهاز حاسوب بفرادة داخل المعمل.
في هذا الدرس سنتعلم كيف نربط برنامج بايثون بفحص عنوان IP الخاص بالجهاز وطباعة حالة الاتصال المباشر.`);
  const [generatedSlides, setGeneratedSlides] = useState<PresentationSlide[] | null>(null);
  const [generatedQuiz, setGeneratedQuiz] = useState<QuizQuestion[] | null>(null);
  const [isCopilotLoading, setIsCopilotLoading] = useState(false);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPresenting, setIsPresenting] = useState(false);

  // 3. Ministry Sync & Community Wall State
  const [ministryUrl, setMinistryUrl] = useState('https://moe.gov.eg/evaluations/ict-secondary-2026');
  const [isSynced, setIsSynced] = useState(true);
  const [postedToWall, setPostedToWall] = useState(false);

  // 4. Paper Exam Models State
  const [paperExams] = useState([
    { id: 'EXM-01', title: 'نموذج اختبار الشهر (نموذج أ)', type: 'ورقي (Form A)', pages: 2, status: 'جاهز للطباعة 🖨️' },
    { id: 'EXM-02', title: 'نموذج اختبار الشهر (نموذج ب)', type: 'ورقي (Form B)', pages: 2, status: 'جاهز للطباعة 🖨️' },
    { id: 'EXM-03', title: 'مراجعة الوحدات النمطية والتطبيقات العملية', type: 'ورقية شاطرة', pages: 4, status: 'جاهز للطباعة 🖨️' },
  ]);

  // AI Planner Generator
  const handleGenerateMonthlyPlan = () => {
    setIsGeneratingPlan(true);
    setTimeout(() => {
      setIsGeneratingPlan(false);
      celebrate('✨ تم توليد خطة الـ 8 ساعات الشهرية وتوزيعها على النتيجة التلقائية بذكاء Gemini AI!');
    }, 800);
  };

  // AI Book Content Converter to Slides + 10 Quiz Questions
  const handleConvertBookContent = () => {
    if (!bookRawText.trim()) return;
    setIsCopilotLoading(true);

    setTimeout(() => {
      setIsCopilotLoading(false);

      const mockSlides: PresentationSlide[] = [
        {
          id: 1,
          title: 'الهدف التعليمي والشرح النظري: بروتوكولات الشبكة',
          theoryContent: 'تعتبر بروتوكولات Network Protocols بمثابة القواعد الموحدة للتفاهم بين أجهزة الحاسوب عبر الإنترنت والشبكات المحلية (LAN).',
          practicalTask: 'المفهوم النظرية: عنوان IP وبورتات الاتصال المعتمدة.',
          slideType: 'INTRO'
        },
        {
          id: 2,
          title: 'العنوان الرقمي (IP Address) والاتصال المباشر',
          theoryContent: 'يتكون IPv4 من 4 أجزاء (Octets) مفصولة بنقاط، مثل 192.168.1.100.',
          practicalTask: 'افتح موجه الأوامر (CMD) واكتب الأمر ipconfig للتعرف على عنوان جهازك بالمعمل.',
          codeSnippet: 'import socket\nhostname = socket.gethostname()\nip_address = socket.gethostbyname(hostname)\nprint(f"عنوان جهاز المعمل: {ip_address}")',
          slideType: 'PRACTICAL_LAB'
        },
        {
          id: 3,
          title: 'تطبيق عملي حقيقي على أجهزة المعمل والشبكة',
          theoryContent: 'سنقوم بتشغيل برمجية بايثون لفحص الاتصال ببروتوكولات Ping والتأكد من استجابة السيرفر المحلي.',
          practicalTask: 'تطبيق كود الفحص الشبكي ومشاركة النتيجة مع أجهزة زملائك بالمعمل.',
          codeSnippet: 'import os\nresponse = os.system("ping -c 1 8.8.8.8")\nif response == 0:\n    print("الاتصال بالشبكة ممتاز!")',
          slideType: 'NETWORK'
        }
      ];

      const mockQuestions: QuizQuestion[] = [
        { id: 1, type: 'FILL_BLANK', questionText: 'يتكون عنوان IPv4 من ..... أجزاء تفصل بينها نقاط.', correctAnswer: '4' },
        { id: 2, type: 'FILL_BLANK', questionText: 'يستخدم بروتوكول ..... لتصفح المواقع الإلكترونية بأمان عبر الشبكة.', correctAnswer: 'HTTPS' },
        { id: 3, type: 'FILL_BLANK', questionText: 'في بايثون نستخدم مكتبة ..... للحصول على اسم الجهاز وعنوان الشبكة.', correctAnswer: 'socket' },
        { id: 4, type: 'FILL_BLANK', questionText: 'الأمر المستخدم في موجه الأوامر لمعرفة عنوان IP الجهاز هو .....', correctAnswer: 'ipconfig' },
        { id: 5, type: 'FILL_BLANK', questionText: 'تعتبر الذاكرة ..... ذاكرة مؤقتة تفقد بياناتها بانقطاع التيار.', correctAnswer: 'RAM' },
        { id: 6, type: 'TRUE_FALSE', questionText: 'بروتوكول TCP ينظم نقل حزم البيانات ويضمن وصولها كاملاً.', correctAnswer: 'صح', options: ['صح', 'خطأ'] },
        { id: 7, type: 'TRUE_FALSE', questionText: 'عنوان IP المكون من 192.168.1.1 هو عنوان خارجي عام.', correctAnswer: 'خطأ', options: ['صح', 'خطأ'] },
        { id: 8, type: 'TRUE_FALSE', questionText: 'تسمح مكتبة os في بايثون بتنفيذ أوامر نظام التشغيل.', correctAnswer: 'صح', options: ['صح', 'خطأ'] },
        { id: 9, type: 'TRUE_FALSE', questionText: 'تعتبر ذاكرة ROM ذاكرة القراءة فقط الدائمة.', correctAnswer: 'صح', options: ['صح', 'خطأ'] },
        { id: 10, type: 'TRUE_FALSE', questionText: 'يمكن تشغيل أكواد بايثون على الأجهزة بدون الحاجة لمفسر Python.', correctAnswer: 'خطأ', options: ['صح', 'خطأ'] },
      ];

      setGeneratedSlides(mockSlides);
      setGeneratedQuiz(mockQuestions);
      setCurrentSlideIndex(0);
      celebrate('✨ تم تحويل محتوى كتاب المادة إلى عرض تفاعلي و10 أسئلة تقييمية بنجاح!');
    }, 700);
  };

  // Convert Weekly Quiz to Community Wall 5 Daily Questions
  const handleConvertToCommunityWall = () => {
    setPostedToWall(true);
    celebrate('🚀 تم بنجاح تحويل التقييم إلى 5 أسئلة يومية حماسية ونشرها فوراً على جدار مجتمع الطلاب مع مكافآت النقاط والشارات!');
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Sub-Tabs Navigation */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl space-y-4">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>المساعد التعليمي ومولد الخطة التفاعلية 8 ساعات/شهر</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-mono">
                  AI Lesson Copilot
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                تخطيط سير الدروس الشهري، تحويل الكتب لعروض، مزامنة روابط الوزارة، والاختبارات الورقية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSubTab('MONTHLY_PLANNER')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'MONTHLY_PLANNER'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Calendar size={15} />
              <span>خطة الـ 8 ساعات الشهرية</span>
            </button>

            <button
              onClick={() => setActiveSubTab('SLIDE_COPILOT')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'SLIDE_COPILOT'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Presentation size={15} />
              <span>تحويل الكتب لعروض وأسئلة 📽️</span>
            </button>

            <button
              onClick={() => setActiveSubTab('MINISTRY_SYNC')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'MINISTRY_SYNC'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Globe size={15} />
              <span>رابط الوزارة وجدار الطلاب 🌐</span>
            </button>

            <button
              onClick={() => setActiveSubTab('PAPER_EXAMS')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'PAPER_EXAMS'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <FileText size={15} />
              <span>الاختبارات الورقية والتذكيرات 📝</span>
            </button>
          </div>
        </div>

      </div>

      {/* Sub-Tab 1: Monthly Lesson Planner (8 Hours / Month Standard) */}
      {activeSubTab === 'MONTHLY_PLANNER' && (
        <div className="space-y-5 animate-fadeIn">
          
          {/* Controls Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span>المولد الذكي لخطة سير الدروس الشهرية (المعيار الدولي: 8 ساعات / الشهر)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  توزيع تلقائي دقيق للمنهج: ساعتان أسبوعياً (ساعة لكل محاضرة)، شامل الشرح النظري، التطبيق الحاسوبي/الشبكي، والتقييمات.
                </p>
              </div>

              <button
                onClick={handleGenerateMonthlyPlan}
                disabled={isGeneratingPlan}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer transition-all active:scale-95"
              >
                <Sparkles size={16} />
                <span>{isGeneratingPlan ? 'جاري توليد الخطة بالذكاء الاصطناعي...' : 'توليد الخطة بالذكاء الاصطناعي 🪄'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">المادة والدورة التدريبية</label>
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="البرمجة بلغة بايثون والذكاء الاصطناعي">البرمجة بلغة بايثون والذكاء الاصطناعي</option>
                  <option value="تطوير تطبيقات الويب Full-Stack">تطوير تطبيقات الويب Full-Stack</option>
                  <option value="شبكات الحاسب والأمن السيبراني">شبكات الحاسب والأمن السيبراني</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">الشهر والأكاديمية</label>
                <input
                  type="text"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-bold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">نظام المحاضرات المعتمد</label>
                <input
                  type="text"
                  disabled
                  value={lessonDays}
                  className="w-full p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-emerald-400 text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Monthly Sessions 8-Hour Table Grid */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                <span>مخطط الساعات الـ 8 الموزعة على الشهر التقويمي (ساعة/محاضرة)</span>
              </span>
              <span className="text-xs text-indigo-300 font-mono font-bold">8 / 8 ساعات دراسية موثقة</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {monthlySessions.map((session) => (
                <div 
                  key={session.hourNumber}
                  className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-indigo-500/40 space-y-3 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 font-mono text-xs font-bold">
                      الساعة الدراسية #{session.hourNumber} (الأسبوع {session.weekNumber})
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                      <Calendar size={12} />
                      <span>{session.dateStr}</span>
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white leading-snug">
                    {session.topicTitle}
                  </h4>

                  <div className="space-y-1.5 text-xs text-slate-300 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <div className="flex items-start gap-1.5">
                      <BookOpen size={14} className="text-indigo-400 shrink-0 mt-0.5" />
                      <div><strong className="text-slate-400">الهدف النظري:</strong> {session.theoreticalGoal}</div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Laptop size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                      <div><strong className="text-slate-400">التطبيق الحاسوبي/الشبكي:</strong> {session.practicalLabExercise}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1 text-amber-300 font-medium">
                      <Award size={13} />
                      <span>{session.evaluationType}</span>
                    </span>
                    <span className="text-emerald-400 font-semibold">مدة الحصة: 60 دقيقة</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* Sub-Tab 2: AI Slide & Content Copilot (المساعد التعليمي وتحويل الكتب) */}
      {activeSubTab === 'SLIDE_COPILOT' && (
        <div className="space-y-5 animate-fadeIn">
          
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Presentation className="w-5 h-5 text-indigo-400" />
                  <span>المساعد التعليمي الذكي وتحويل صفحة الكتاب إلى عروض تفاعلية و10 أسئلة</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  ضع النص أو صفحات كتاب المادة ليقوم الذكاء الاصطناعي بتوليد عرض بصرى شاطر و10 أسئلة تقييمية (5 أكمل + 5 صح/خطأ).
                </p>
              </div>

              {/* Path Selection */}
              <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAcademicPath('EGYPTIAN')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    academicPath === 'EGYPTIAN' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🇪🇬 المسار العربي (المناهج)
                </button>
                <button
                  type="button"
                  onClick={() => setAcademicPath('LANGUAGES')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    academicPath === 'LANGUAGES' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🇬🇧 مسار اللغات
                </button>
                <button
                  type="button"
                  onClick={() => setAcademicPath('INTERNATIONAL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    academicPath === 'INTERNATIONAL' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🌐 المسار الدولي
                </button>
              </div>
            </div>

            {/* Content Input Box */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                أدخل أو الصق نص صفحات الكتاب والموضوع التعليمي:
              </label>
              <textarea
                rows={4}
                value={bookRawText}
                onChange={(e) => setBookRawText(e.target.value)}
                placeholder="انسخ ونسب موضوع الدرس أو صفحة الكتاب هنا..."
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-2xl text-white text-xs leading-relaxed focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            <button
              onClick={handleConvertBookContent}
              disabled={isCopilotLoading}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:opacity-90 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xl shadow-indigo-950/50 cursor-pointer"
            >
              <Bot size={18} />
              <span>{isCopilotLoading ? 'جاري تحليل كتاب المادة وتوليد العروض والأسئلة...' : 'تحويل صفحة الكتاب لـ عروض تقديمية تفاعلية + 10 أسئلة 🪄'}</span>
            </button>
          </div>

          {/* Generated Interactive Presentation Viewer */}
          {generatedSlides && generatedSlides.length > 0 && (
            <div className="bg-slate-900 border border-indigo-500/40 rounded-3xl p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-2">
                  <Presentation size={16} />
                  <span>العرض التقديمي الشاطر التفاعلي (Interactive Slides Copilot)</span>
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  شريحة {currentSlideIndex + 1} من {generatedSlides.length}
                </span>
              </div>

              {/* Slide Screen View */}
              <div className="bg-gradient-to-br from-slate-950 via-[#0f172a] to-slate-950 border-2 border-indigo-500/30 rounded-2xl p-8 space-y-6 text-center shadow-inner relative min-h-[280px] flex flex-col justify-center">
                <div className="inline-block px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold mx-auto">
                  {generatedSlides[currentSlideIndex].slideType}
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {generatedSlides[currentSlideIndex].title}
                </h2>

                <p className="text-sm text-slate-200 leading-relaxed max-w-2xl mx-auto">
                  {generatedSlides[currentSlideIndex].theoryContent}
                </p>

                <div className="p-4 bg-slate-900/90 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 max-w-xl mx-auto text-right space-y-1">
                  <strong className="text-white block">💻 التطبيق العملي المباشر على الأجهزة والشبكات:</strong>
                  <p>{generatedSlides[currentSlideIndex].practicalTask}</p>
                </div>

                {generatedSlides[currentSlideIndex].codeSnippet && (
                  <div className="p-3 bg-slate-900 rounded-xl font-mono text-xs text-cyan-400 text-left border border-slate-800 max-w-xl mx-auto overflow-x-auto">
                    <pre>{generatedSlides[currentSlideIndex].codeSnippet}</pre>
                  </div>
                )}
              </div>

              {/* Slide Navigation Controls */}
              <div className="flex items-center justify-between">
                <button
                  disabled={currentSlideIndex === 0}
                  onClick={() => setCurrentSlideIndex(prev => Math.max(0, prev - 1))}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronRight size={16} />
                  <span>الشريحة السابقة</span>
                </button>

                <div className="flex gap-1">
                  {generatedSlides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentSlideIndex(idx)}
                      className={`w-3 h-3 rounded-full transition-all ${
                        idx === currentSlideIndex ? 'bg-indigo-400 w-6' : 'bg-slate-700'
                      }`}
                    />
                  ))}
                </div>

                <button
                  disabled={currentSlideIndex === generatedSlides.length - 1}
                  onClick={() => setCurrentSlideIndex(prev => Math.min(generatedSlides.length - 1, prev + 1))}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>الشريحة التالية</span>
                  <ChevronLeft size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Generated 10 Quiz Questions */}
          {generatedQuiz && generatedQuiz.length > 0 && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>الأسئلة التقييمية المفرخة تلقائياً (10 أسئلة كتابية وتفاعلية)</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    تشمل 5 أسئلة أكمل و 5 أسئلة صح وخطأ مع الإجابات النموذجية.
                  </p>
                </div>

                <button
                  onClick={handleConvertToCommunityWall}
                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/40"
                >
                  <Zap size={15} />
                  <span>تحويل التقييم لـ 5 أسئلة يومية حية على جدار الطلاب 🚀</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {generatedQuiz.map((q) => (
                  <div key={q.id} className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 font-mono">
                        سؤال #{q.id} ({q.type === 'FILL_BLANK' ? 'أكمل' : 'صح أم خطأ'})
                      </span>
                      <span className="text-[10px] text-emerald-400 font-bold">الإجابة: {q.correctAnswer}</span>
                    </div>
                    <p className="text-white font-medium">{q.questionText}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* Sub-Tab 3: Ministry Link Sync & Weekly Community Wall */}
      {activeSubTab === 'MINISTRY_SYNC' && (
        <div className="space-y-5 animate-fadeIn">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-indigo-400" />
              <span>مزامنة رابط الوزارة المباشر وتحويل التقييم لجدار التفاعل الطلابي</span>
            </h3>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                رابط الوزارة المباشر لتقييمات المادة والمناهج المصرية:
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon size={16} className="absolute right-3 top-3 text-slate-500" />
                  <input
                    type="url"
                    value={ministryUrl}
                    onChange={(e) => setMinistryUrl(e.target.value)}
                    className="w-full pr-9 pl-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  onClick={() => {
                    setIsSynced(true);
                    success('تم توثيق ومزامنة رابط الوزارة المباشر مع كافة البوابات الذكية بنجاح!');
                  }}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  <span>تأكيد المزامنة</span>
                </button>
              </div>
            </div>

            {postedToWall && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-xs text-emerald-300 space-y-1">
                <span className="font-bold block">✨ التقييم الأسبوعي منشور حالياً على جدار النشاط الطلابي!</span>
                <p className="text-slate-300 text-[11px]">
                  يتم التصحيح التلقائي بواسطة الذكاء الاصطناعي مع توزيـع نقاط الـ XP والـ Badges للطلاب فور إرسال الإجابات.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Paper Exam Models & Scheduled Reminders */}
      {activeSubTab === 'PAPER_EXAMS' && (
        <div className="space-y-5 animate-fadeIn">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <span>نماذج الاختبارات الورقية المجهزة ومراجع الوحدات (Paper Exams)</span>
              </h3>
              <button
                onClick={() => celebrate('📄 تم إعداد نموذج ورقي جديد وجاهز للطباعة')}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Upload size={15} />
                <span>رفع نموذج اختبار ورقي جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {paperExams.map((ex) => (
                <div key={ex.id} className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                      {ex.id}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-bold">{ex.status}</span>
                  </div>

                  <h4 className="text-xs font-bold text-white">{ex.title}</h4>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{ex.type}</span>
                    <span>{ex.pages} صفحات</span>
                  </div>

                  <button
                    onClick={() => window.print()}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>طباعة النموذج الورقي 🖨️</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
