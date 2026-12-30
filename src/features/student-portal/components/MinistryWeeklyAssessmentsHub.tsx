import React, { useState } from 'react';
import { 
  FileUp, 
  Sparkles, 
  Award, 
  CheckCircle2, 
  Clock, 
  Trophy, 
  Play, 
  FileText, 
  Share2, 
  Printer, 
  Download, 
  Check, 
  AlertCircle, 
  Flame, 
  GraduationCap, 
  Users, 
  Send,
  Zap,
  BookOpen,
  RotateCcw
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface MinistryWeeklyAssessmentsHubProps {
  studentName: string;
  studentCode: string;
  onRewardEarned: (xp: number, coins: number) => void;
}

interface WeeklyAssessment {
  id: string;
  weekNumber: number;
  titleArabic: string;
  sourceMinistry: string;
  dueDate: string;
  durationMinutes: number;
  totalQuestions: number;
  status: 'NEW' | 'COMPLETED';
  score?: number;
  questions: {
    id: number;
    questionArabic: string;
    optionsArabic: string[];
    correctIndex: number;
    explanationArabic: string;
  }[];
}

const INITIAL_ASSESSMENTS: WeeklyAssessment[] = [
  {
    id: 'ministry-week-01',
    weekNumber: 1,
    titleArabic: 'التقييم الوزاري الأسبوعي (1): أساسيات الخوارزميات وهياكل البيانات',
    sourceMinistry: 'وزارة التربية والتعليم والتعليم الفني - قطاع التعليم الفني والمهني',
    dueDate: '2026-09-05',
    durationMinutes: 15,
    totalQuestions: 5,
    status: 'NEW',
    questions: [
      {
        id: 1,
        questionArabic: 'ما هي البنية الأنسب لتنفيذ مبدأ "FIFO" (الدخل أولاً يخرج أولاً) في البرمجة؟',
        optionsArabic: ['Stack (المكدس)', 'Queue (الطابور)', 'Tree (الشجرة)', 'Graph (الرسم البياني)'],
        correctIndex: 1,
        explanationArabic: 'الطابور (Queue) يعمل بمبدأ أول داخل وأول خارج (First-In, First-Out).'
      },
      {
        id: 2,
        questionArabic: 'أي من لغات البرمجة التالية تعتبر لغة مفسرة (Interpreted) وشائعة الاستخدام في الذكاء الاصطناعي؟',
        optionsArabic: ['C++', 'Java', 'Python', 'Assembly'],
        correctIndex: 2,
        explanationArabic: 'لغة بايثون (Python) لغة مفسرة وعالية المستوى واسعة الانتشار في علوم البيانات والذكاء الاصطناعي.'
      },
      {
        id: 3,
        questionArabic: 'ما هو الناتج المتوقع لتنفيذ الكود التالي: print(10 // 3)',
        optionsArabic: ['3.333', '3', '4', '103'],
        correctIndex: 1,
        explanationArabic: 'معامل القسمة الصحيحة (//) في بايثون يعطي الناتج الصحيح بدون كسور وهو 3.'
      },
      {
        id: 4,
        questionArabic: 'ما الغرض الأساسي من استخدام الدوال (Functions) في البرمجة؟',
        optionsArabic: ['إبطاء تنفيذ الكود', 'إعادة تكرار نفس الكود بدون تعديل', 'إعادة استخدام الكود وتنظيم البرنامج', 'إلغاء الحاجة للمتغيرات'],
        correctIndex: 2,
        explanationArabic: 'الدوال تتيح إعادة استخدام الكود (Code Reusability) وتقسيم البرنامج إلى أجزاء سهلة الصيانة.'
      },
      {
        id: 5,
        questionArabic: 'ما هو التعقيد الزمني (Time Complexity) للبحث الثنائي (Binary Search) في مصفوفة مرتبة؟',
        optionsArabic: ['O(n)', 'O(n^2)', 'O(log n)', 'O(1)'],
        correctIndex: 2,
        explanationArabic: 'البحث الثنائي يقسم مساحة البحث إلى نصفين في كل خطوة، لذا تعقيده الزمني هو O(log n).'
      }
    ]
  },
  {
    id: 'ministry-week-02',
    weekNumber: 2,
    titleArabic: 'التقييم الوزاري الأسبوعي (2): البرمجة الكائنية وتطبيقات الويب',
    sourceMinistry: 'وزارة التربية والتعليم والتعليم الفني - منصة النجاح الذكية',
    dueDate: '2026-09-12',
    durationMinutes: 20,
    totalQuestions: 4,
    status: 'NEW',
    questions: [
      {
        id: 1,
        questionArabic: 'ما هو المبدأ الذي يسمح بإنشاء فئة جديدة ترث خصائص فئة أخرى في OOP؟',
        optionsArabic: ['التغليف (Encapsulation)', 'تعدد الأشكال (Polymorphism)', 'الوراثة (Inheritance)', 'التجريد (Abstraction)'],
        correctIndex: 2,
        explanationArabic: 'الوراثة (Inheritance) تتيح للفئة الابنة وراثة الخصائص والدوال من الفئة الأب.'
      }
    ]
  }
];

export const MinistryWeeklyAssessmentsHub: React.FC<MinistryWeeklyAssessmentsHubProps> = ({
  studentName,
  studentCode,
  onRewardEarned
}) => {
  const { showToast, celebrate } = useToast();
  const [assessments, setAssessments] = useState<WeeklyAssessment[]>(INITIAL_ASSESSMENTS);
  const [activeQuiz, setActiveQuiz] = useState<WeeklyAssessment | null>(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isCompleted, setIsCompleted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Upload state for curriculum / ministry PDF
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [customAiGeneratedQuiz, setCustomAiGeneratedQuiz] = useState<WeeklyAssessment | null>(null);

  // Leaderboard mock data for assessments
  const [leaderboard, setLeaderboard] = useState([
    { rank: 1, name: 'رفيف أحمد', score: 100, time: '01:45 دقيقة', xp: '+250 XP' },
    { rank: 2, name: 'أحمد مرام', score: 95, time: '02:10 دقيقة', xp: '+200 XP' },
    { rank: 3, name: studentName, score: 90, time: '02:35 دقيقة', xp: '+180 XP', isMe: true },
    { rank: 4, name: 'نيروز خالد', score: 85, time: '03:00 دقيقة', xp: '+150 XP' }
  ]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadedFileName(file.name);

    setTimeout(() => {
      setIsUploading(false);
      showToast(`✨ قام الذكاء الاصطناعي (Gemini RAG) بقراءة ملف "${file.name}" وتوليد تقييم وزاري تفاعلي بنجاح!`, 'success');
      
      const generated: WeeklyAssessment = {
        id: `custom-uploaded-${Date.now()}`,
        weekNumber: assessments.length + 1,
        titleArabic: `تقييم مخصص تم تحليله من: ${file.name}`,
        sourceMinistry: 'رفع خاص معتمد للمنهج الدراسي والمادة العلمية',
        dueDate: '2026-09-20',
        durationMinutes: 15,
        totalQuestions: 3,
        status: 'NEW',
        questions: [
          {
            id: 1,
            questionArabic: `سؤال استنتجه الذكاء الاصطناعي من ملف المنهج المرفق (${file.name}): ما هي الأهمية التطبيقية للمفاهيم المشروحة؟`,
            optionsArabic: ['تحسين الكفاءة البرمجية', 'تقليل الأخطاء بنسبة 50%', 'جميع ما سبق صحيح', 'لا شيء مما ذكر'],
            correctIndex: 2,
            explanationArabic: 'استناداً للوحدة المرفقة، التطبيق العملي يجمع بين كفاءة الأداء وتقليل الأخطاء.'
          },
          {
            id: 2,
            questionArabic: 'كيف يمكن تطبيق المعايير المعمارية الواردة في المستند عملياً؟',
            optionsArabic: ['باستخدام التصميم الوحدي (Modular Design)', 'باستخدام الأكواد البدائية', 'بدون اختبارات', 'عبر الحذف والتعديل العشوائي'],
            correctIndex: 0,
            explanationArabic: 'التصميم الوحدي هو الأساس الموصى به في المنهج.'
          }
        ]
      };

      setAssessments(prev => [generated, ...prev]);
      setCustomAiGeneratedQuiz(generated);
    }, 2000);
  };

  const handleStartQuiz = (assessment: WeeklyAssessment) => {
    setActiveQuiz(assessment);
    setCurrentQIdx(0);
    setAnswers({});
    setIsCompleted(false);
  };

  const handleSelectAnswer = (qId: number, optIdx: number) => {
    setAnswers(prev => ({
      ...prev,
      [qId]: optIdx
    }));
  };

  const handleFinishQuiz = () => {
    if (!activeQuiz) return;

    let correctCount = 0;
    activeQuiz.questions.forEach(q => {
      if (answers[q.id] === q.correctIndex) {
        correctCount++;
      }
    });

    const percent = Math.round((correctCount / activeQuiz.questions.length) * 100);
    setQuizScore(percent);
    setIsCompleted(true);

    const xpEarned = percent >= 80 ? 250 : 150;
    const coinsEarned = percent >= 80 ? 50 : 25;

    onRewardEarned(xpEarned, coinsEarned);
    celebrate(`🏆 مبروك! أكملت التقييم الوزاري بنتيجة ${percent}% وحصلت على +${xpEarned} XP و +${coinsEarned} عملة ذهبية!`);

    // Update assessment status
    setAssessments(prev => prev.map(a => a.id === activeQuiz.id ? { ...a, status: 'COMPLETED', score: percent } : a));

    // Send notification simulation to trainer & center manager
    showToast('📢 تم إرسال تقرير الذكاء الاصطناعي الفوري إلى ولي الأمر، المدرب، وإدارة المركز الرئيسي.', 'success');
  };

  return (
    <div className="space-y-6">
      
      {/* Header & PDF Upload for Ministry Curriculum RAG */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border border-indigo-500/30 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-right">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>التقييمات الوزارية والذكاء الاصطناعي (RAG)</span>
            </span>
            <span className="text-xs text-emerald-400 font-mono font-bold">● نظام تفاعلي بنمط كاهوت</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white">
            منصة التقييمات الأسبوعية التفاعلية ومحرك التحليل الذكي
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            استلم التقييمات الأسبوعية الصادرة من الوزارة أو ارفع ملف المنهج (PDF) ليقوم الذكاء الاصطناعي بتحليله فوراً وتوليد اختبار كاهوت تفاعلي مع إصدار تقارير أداء فورية للطالب، ولي الأمر، المدرب، والمركز الرئيسي.
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-center gap-2 w-full md:w-auto">
          <label className="w-full md:w-auto px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-2xl shadow-lg cursor-pointer flex items-center justify-center gap-2 transition-all">
            <FileUp className="w-4 h-4" />
            <span>رفع ملف المنهج أو تقييم الوزارة (PDF)</span>
            <input type="file" accept=".pdf,.txt,.doc,.docx" onChange={handleFileUpload} className="hidden" />
          </label>
          {isUploading && (
            <span className="text-[11px] text-amber-300 animate-pulse font-mono">
              جاري تحليل وتدريب النموذج على الملف ({uploadedFileName})...
            </span>
          )}
        </div>
      </div>

      {/* Active Quiz Player (Kahoot-Style) */}
      {activeQuiz && !isCompleted && (
        <div className="bg-[#0f172a] border-2 border-indigo-500/50 rounded-3xl p-6 shadow-2xl space-y-6 animate-in zoom-in-95">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs text-indigo-400 font-bold">{activeQuiz.sourceMinistry}</span>
              <h4 className="text-base sm:text-lg font-black text-white mt-0.5">{activeQuiz.titleArabic}</h4>
            </div>
            <button
              onClick={() => setActiveQuiz(null)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl cursor-pointer"
            >
              إلغاء والعودة
            </button>
          </div>

          <div className="bg-[#131c31] border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3">
              <span className="font-bold text-amber-400">سؤال {currentQIdx + 1} من {activeQuiz.questions.length}</span>
              <span className="bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                نمط كاهوت التفاعلي السريع ⚡
              </span>
            </div>

            <h5 className="text-base sm:text-lg font-bold text-white leading-relaxed">
              {activeQuiz.questions[currentQIdx].questionArabic}
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeQuiz.questions[currentQIdx].optionsArabic.map((opt, optIdx) => {
                const qId = activeQuiz.questions[currentQIdx].id;
                const isSelected = answers[qId] === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectAnswer(qId, optIdx)}
                    className={`p-4 rounded-2xl border text-right text-xs sm:text-sm font-bold transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-white shadow-lg'
                        : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span>{opt}</span>
                    <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                      isSelected ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-600'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              onClick={() => setCurrentQIdx(prev => Math.max(0, prev - 1))}
              disabled={currentQIdx === 0}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold disabled:opacity-40"
            >
              السؤال السابق
            </button>

            {currentQIdx < activeQuiz.questions.length - 1 ? (
              <button
                onClick={() => setCurrentQIdx(prev => Math.min(activeQuiz.questions.length - 1, prev + 1))}
                className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow"
              >
                السؤال التالي
              </button>
            ) : (
              <button
                onClick={handleFinishQuiz}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs shadow-lg shadow-amber-500/30 cursor-pointer"
              >
                تسليم التقييم وعرض النتيجة والتقرير الذكي
              </button>
            )}
          </div>
        </div>
      )}

      {/* Completed Quiz & 4-Way AI Report */}
      {activeQuiz && isCompleted && (
        <div className="bg-[#0f172a] border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto text-emerald-400 shadow-xl">
            <Award className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-bold text-slate-400">تقرير الذكاء الاصطناعي الشامل للجهات الأربع</span>
            <h3 className="text-xl sm:text-2xl font-black text-white mt-1">{activeQuiz.titleArabic}</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
            <div className="bg-[#131c31] border border-slate-800 p-4 rounded-2xl">
              <span className="text-[10px] text-slate-400 block">درجة التقييم</span>
              <strong className="text-2xl font-black font-mono text-emerald-400">{quizScore}%</strong>
            </div>
            <div className="bg-[#131c31] border border-slate-800 p-4 rounded-2xl">
              <span className="text-[10px] text-slate-400 block">نقاط XP المكتسبة</span>
              <strong className="text-2xl font-black font-mono text-amber-400">+250 XP</strong>
            </div>
            <div className="bg-[#131c31] border border-slate-800 p-4 rounded-2xl">
              <span className="text-[10px] text-slate-400 block">العملات الذهبية</span>
              <strong className="text-2xl font-black font-mono text-amber-300">+50 🪙</strong>
            </div>
            <div className="bg-[#131c31] border border-slate-800 p-4 rounded-2xl">
              <span className="text-[10px] text-slate-400 block">حالة الإرسال</span>
              <strong className="text-xs font-bold text-emerald-300 mt-1 block">تم إرسال التقارير بسلام</strong>
            </div>
          </div>

          {/* AI Model Answers & Explanation */}
          <div className="bg-[#131c31] border border-slate-800 rounded-2xl p-5 text-right space-y-3 max-w-3xl mx-auto">
            <h4 className="text-xs font-black text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>الإجابات النموذجية والتحليل الشامل من نموذج الذكاء الاصطناعي:</span>
            </h4>
            <div className="space-y-2 text-xs text-slate-300">
              {activeQuiz.questions.map((q, i) => (
                <div key={q.id} className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1">
                  <span className="font-bold text-white block">السؤال {i+1}: {q.questionArabic}</span>
                  <span className="text-emerald-400 block font-medium">✔ الإجابة الصحيحة: {q.optionsArabic[q.correctIndex]}</span>
                  <p className="text-slate-400 text-[11px]">{q.explanationArabic}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => setActiveQuiz(null)}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg cursor-pointer"
            >
              العودة لقائمة التقييمات الأسبوعية
            </button>
          </div>
        </div>
      )}

      {/* Available Assessments List & Live Leaderboard */}
      {!activeQuiz && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>التقييمات الأسبوعية المتاحة للتسليم</span>
            </h4>

            <div className="space-y-3">
              {assessments.map(item => (
                <div 
                  key={item.id}
                  className="bg-[#0f172a] border border-slate-800 hover:border-slate-700 rounded-3xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {item.sourceMinistry}
                      </span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded ${
                        item.status === 'COMPLETED' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {item.status === 'COMPLETED' ? `مكتمل (${item.score}%)` : 'مطلوب الحل الآن'}
                      </span>
                    </div>

                    <h5 className="text-sm sm:text-base font-bold text-white">{item.titleArabic}</h5>
                    
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>المدة: {item.durationMinutes} دقيقة</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                        <span>عدد الأسئلة: {item.totalQuestions} أسئلة</span>
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <button
                      onClick={() => handleStartQuiz(item)}
                      className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all ${
                        item.status === 'COMPLETED'
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{item.status === 'COMPLETED' ? 'إعادة مراجعة التقييم' : 'بدء التقييم التفاعلي'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Leaderboard for Weekly Assessment */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>لوحة صدارة التقييم الأسبوعي 🏆</span>
            </h4>
            <p className="text-xs text-slate-400">
              ترتيب الطلاب الفوري بناءً على السرعة والدقة في حل التقييمات الأسبوعية.
            </p>

            <div className="space-y-2.5">
              {leaderboard.map(lb => (
                <div 
                  key={lb.rank}
                  className={`p-3 rounded-2xl border flex items-center justify-between text-xs transition-all ${
                    lb.isMe 
                      ? 'bg-amber-500/10 border-amber-500/40 text-white font-bold' 
                      : 'bg-slate-900/80 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ${
                      lb.rank === 1 ? 'bg-amber-400 text-slate-950' : lb.rank === 2 ? 'bg-slate-300 text-slate-950' : lb.rank === 3 ? 'bg-amber-700 text-white' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {lb.rank}
                    </span>
                    <div>
                      <span className="block font-bold">{lb.name}</span>
                      <span className="text-[10px] text-slate-400">{lb.time}</span>
                    </div>
                  </div>

                  <div className="text-left font-mono">
                    <span className="block font-black text-emerald-400">{lb.score}%</span>
                    <span className="text-[10px] text-amber-400">{lb.xp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
