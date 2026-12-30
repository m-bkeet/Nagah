import React, { useState } from 'react';
import { 
  Bot, 
  Sparkles, 
  Layers, 
  Cpu, 
  FileText, 
  Code2, 
  FileCheck2, 
  HelpCircle, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  RotateCcw, 
  Download, 
  Copy, 
  Sliders, 
  Zap, 
  Award,
  ChevronRight,
  BookOpen,
  Share2,
  ListOrdered
} from 'lucide-react';
import confetti from 'canvas-confetti';

export type AiHubTab = 'MODEL_ROUTER' | 'CONTENT_FACTORY' | 'HOMEWORK_GEN' | 'EXAM_GEN' | 'AI_GRADER' | 'STUDENT_MENTOR';

export const AiCenterView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AiHubTab>('MODEL_ROUTER');

  // Model Router State
  const [selectedTaskType, setSelectedTaskType] = useState<'TEXT_REASONING' | 'VOICE_ACOUSTICS' | 'VISION_OCR' | 'CODE_ANALYSIS' | 'ANALYTICS'>('CODE_ANALYSIS');
  const [modelLogs, setModelLogs] = useState<{ id: string; time: string; model: string; latencyMs: number; status: 'OK' | 'FALLBACK'; tokenCost: number }[]>([
    { id: 'log-1', time: '10:42:01', model: 'Gemini 2.5 Flash', latencyMs: 340, status: 'OK', tokenCost: 120 },
    { id: 'log-2', time: '10:44:18', model: 'Whisper / TTS Native', latencyMs: 210, status: 'OK', tokenCost: 45 },
    { id: 'log-3', time: '10:45:00', model: 'Code-Assist AST Engine', latencyMs: 410, status: 'OK', tokenCost: 280 }
  ]);

  // Content Factory State
  const [contentDomain, setContentDomain] = useState<'CS_PROGRAMMING' | 'AI_ROBOTICS' | 'SCHOOL_CURRICULUM' | 'CORPORATE_TRAINING'>('CS_PROGRAMMING');
  const [contentType, setContentType] = useState<'EXPLANATION' | 'SUMMARY' | 'CHEAT_SHEET' | 'EXERCISE_BANK' | 'FLASHCARDS' | 'DIALOGUE'>('EXPLANATION');
  const [contentTopic, setContentTopic] = useState('شرح هياكل البيانات: Binary Search Tree وكيفية تطبيقها في بايثون');
  const [generatedOutput, setGeneratedOutput] = useState<string | null>(
    `# 🌳 شجرة البحث الثنائية (Binary Search Tree - BST)\n\n### 1. المفهوم الأساسي\nشجرة البحث الثنائية هي هيكل بيانات شجري يتميز بأن لكل عقدة (Node) ابنان كحد أقصى، حيث تكون جميع القيم في الشجرة الفرعية اليسرى أصغر من قيمة العقدة الحالية، وجميع القيم في الشجرة الفرعية اليمنى أكبر منها.\n\n### 2. الكود البرمجي بلغة Python:\n\`\`\`python\nclass Node:\n    def __init__(self, key):\n        self.left = None\n        self.right = None\n        self.val = key\n\ndef insert(root, key):\n    if root is None:\n        return Node(key)\n    if key < root.val:\n        root.left = insert(root.left, key)\n    else:\n        root.right = insert(root.right, key)\n    return root\n\`\`\`\n\n### 3. تدريب تطبيقي للطلاب:\nاكتب دالة \`search(root, key)\` التي ترجع \`True\` إذا وُجد العنصر داخل الشجرة، مع حساب التعقيد الزمني $O(\\log n)$.`
  );
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);

  // AI Homework Generator State
  const [hwCourse, setHwCourse] = useState('مسار الذكاء الاصطناعي وبايثون');
  const [hwUnit, setHwUnit] = useState('الوحدة الثالثة: البرمجة كائنية التوجه (OOP)');
  const [hwDifficulty, setHwDifficulty] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'DIFFERENTIATED'>('DIFFERENTIATED');
  const [hwQuestionCount, setHwQuestionCount] = useState(5);
  const [isGeneratingHw, setIsGeneratingHw] = useState(false);

  // AI Exam Generator State
  const [examType, setExamType] = useState<'CLASS_QUIZ' | 'MIDTERM' | 'FINAL_EXAM' | 'PLACEMENT'>('FINAL_EXAM');
  const [selectedQuestionFormats, setSelectedQuestionFormats] = useState<string[]>(['MCQ', 'CODE_SANDBOX', 'TRUE_FALSE', 'MATCHING']);

  // AI Grader State
  const [studentCodeSubmission, setStudentCodeSubmission] = useState(
`def calculate_fibonacci(n):
    if n <= 0:
        return 0
    elif n == 1:
        return 1
    else:
        # recursion without memoization
        return calculate_fibonacci(n-1) + calculate_fibonacci(n-2)`
  );
  const [gradingResult, setGradingResult] = useState<{
    score: number;
    astValid: boolean;
    complexityEstimate: string;
    pedagogicalHintArabic: string;
    rubricBreakdown: { criteria: string; pointsEarned: number; maxPoints: number; comment: string }[];
  } | null>({
    score: 85,
    astValid: true,
    complexityEstimate: 'O(2^n) - Exponential',
    pedagogicalHintArabic: 'الكود صحيح منطقياً، لكن عند زيادة قيمة n إلى أكثر من 30 سيحدث بطء ملحوظ. فكر في استخدام التكرار (Iteration) أو التخزين المؤقت (Memoization).',
    rubricBreakdown: [
      { criteria: 'صحة المنطق والشروط الحدية (Base Cases)', pointsEarned: 40, maxPoints: 40, comment: 'تمت معالجة n=0 و n=1 بنجاح' },
      { criteria: 'كفاءة التعقيد الزمني (Time Complexity)', pointsEarned: 25, maxPoints: 35, comment: 'الاستدعاء التكراري الأسي يحتاج تحسين' },
      { criteria: 'نظافة الكود والتسميات (Clean Code)', pointsEarned: 20, maxPoints: 25, comment: 'الأسماء واضحة ولكن ينقص توثيق Docstring' },
    ]
  });

  const handleGenerateContent = () => {
    setIsGeneratingContent(true);
    setTimeout(() => {
      setIsGeneratingContent(false);
      confetti({ particleCount: 30, spread: 50 });
    }, 1200);
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-lg shadow-purple-900/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-black text-white">مركز الذكاء الاصطناعي ومصنع المحتوى</h1>
            <p className="text-xs text-slate-400 font-medium">
              طبقة توجيه النماذج الذكية (Model Router)، مصنع الاختبارات والواجبات، والمصحح الآلي
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1 bg-emerald-950 text-emerald-300 rounded-lg border border-emerald-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            طبقة AI Router جاهزة ومتصلة
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 bg-[#131c31] p-1.5 rounded-2xl border border-slate-800 overflow-x-auto no-scrollbar">
        {[
          { id: 'MODEL_ROUTER', label: 'توجيه النماذج (Router)', icon: Cpu },
          { id: 'CONTENT_FACTORY', label: 'مصنع المحتوى', icon: Sparkles },
          { id: 'HOMEWORK_GEN', label: 'توليد الواجبات', icon: FileText },
          { id: 'EXAM_GEN', label: 'توليد الاختبارات', icon: ListOrdered },
          { id: 'AI_GRADER', label: 'المصحح الذكي', icon: FileCheck2 },
          { id: 'STUDENT_MENTOR', label: 'المرشد الطلابي', icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AiHubTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white shadow-md font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-purple-300" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. AI MODEL ROUTER */}
      {/* ========================================================================= */}
      {activeTab === 'MODEL_ROUTER' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">مصفوفة توزيع المهام على النماذج</h2>
                <p className="text-xs text-slate-500">يختار النظام تلقائياً النموذج الأنسب لكل مهمة مع خطة بديلة (Fallback) فورية</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { task: 'توليد المحتوى والنصوص المعقدة', primary: 'Gemini 2.5 Pro', fallback: 'Claude / GPT-4o', latency: '~420ms', status: 'Active' },
                { task: 'تحليل الأكواد وتصحيح البرمجة', primary: 'Code-Assist AST Engine', fallback: 'Gemini 2.5 Flash', latency: '~310ms', status: 'Active' },
                { task: 'التحليل الصوتي والصوتيات في معمل اللغات', primary: 'Whisper / Web Speech Engine', fallback: 'Native Neural TTS', latency: '~190ms', status: 'Active' },
                { task: 'التعرف على الصور وإيصالات الدفع (OCR)', primary: 'Gemini Vision Pipeline', fallback: 'Tesseract OCR', latency: '~580ms', status: 'Active' },
              ].map((item, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800">{item.task}</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">متصل</span>
                  </div>
                  <div className="text-[11px] text-slate-600 space-y-1">
                    <div>النموذج الأساسي: <strong className="text-violet-700 font-mono">{item.primary}</strong></div>
                    <div>النموذج الاحتياطي: <span className="text-slate-500 font-mono">{item.fallback}</span></div>
                    <div className="text-[10px] text-slate-400">متوسط زمن الاستجابة: {item.latency}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Router Logs */}
            <div className="p-3 bg-slate-900 text-slate-200 rounded-xl text-xs font-mono space-y-1.5">
              <div className="text-[11px] text-amber-400 font-bold border-b border-slate-800 pb-1 flex items-center justify-between">
                <span>سجل استدعاءات الـ Router اللحظي (Audit Log)</span>
                <span>Latency / Cost Tracking</span>
              </div>
              {modelLogs.map(log => (
                <div key={log.id} className="flex items-center justify-between text-[11px]">
                  <span>[{log.time}] {log.model}</span>
                  <span className="text-emerald-400">{log.latencyMs}ms</span>
                  <span className="text-slate-400">{log.tokenCost} tokens</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-700" />
              سياسات الحدود والحماية (Rate Limiting)
            </h3>
            <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <strong className="text-slate-900 block mb-0.5">عزل الخوادم والمفاتيح:</strong>
                جميع الاتصالات بالنماذج تتم عبر خادم خلفي آمن دون كشف أي مفاتيح في المتصفح.
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <strong className="text-slate-900 block mb-0.5">التبديل التلقائي (Auto-Failover):</strong>
                عند تجاوز حدود الاستخدام (Rate Limit) ينتقل الطلب فوراً للنموذج البديل دون انقطاع الحصة.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. AI CONTENT FACTORY */}
      {/* ========================================================================= */}
      {activeTab === 'CONTENT_FACTORY' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-black text-slate-900">إعدادات المحتوى</h3>
            
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 block">المجال:</label>
              <select
                value={contentDomain}
                onChange={e => setContentDomain(e.target.value as any)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              >
                <option value="CS_PROGRAMMING">علوم الحاسب والبرمجة</option>
                <option value="AI_ROBOTICS">الذكاء الاصطناعي والروبوتات</option>
                <option value="SCHOOL_CURRICULUM">المناهج المدرسية واللغات</option>
                <option value="CORPORATE_TRAINING">الدورات المهنية والاستشارات</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 block">نوع المحتوى المطلوب:</label>
              <select
                value={contentType}
                onChange={e => setContentType(e.target.value as any)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              >
                <option value="EXPLANATION">شرح تفصيلي مع كود</option>
                <option value="SUMMARY">ملخص مركز ومذكرة</option>
                <option value="CHEAT_SHEET">بطاقة مراجعة سريعة (Cheat Sheet)</option>
                <option value="EXERCISE_BANK">بنك تمارين متدرجة</option>
                <option value="FLASHCARDS">مجموعة بطاقات تعليمية</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 block">عنوان أو موضوع الدرس:</label>
              <textarea
                value={contentTopic}
                onChange={e => setContentTopic(e.target.value)}
                rows={3}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900"
              />
            </div>

            <button
              onClick={handleGenerateContent}
              disabled={isGeneratingContent}
              className="w-full py-2 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              {isGeneratingContent ? 'جاري الإنتاج الذكي...' : 'توليد المحتوى'}
            </button>
          </div>

          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-black text-slate-900">المحتوى المُنتج</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => navigator.clipboard.writeText(generatedOutput || '')}
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 text-xs font-bold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> نسخ
                </button>
                <button className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 text-xs font-bold flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" /> تصدير PDF
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs leading-relaxed text-slate-800 font-sans whitespace-pre-wrap max-h-[420px] overflow-y-auto">
              {generatedOutput}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. AI HOMEWORK & EXAM GENERATOR */}
      {/* ========================================================================= */}
      {(activeTab === 'HOMEWORK_GEN' || activeTab === 'EXAM_GEN') && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                {activeTab === 'HOMEWORK_GEN' ? 'مولد الواجبات المتمايزة (Differentiated AI Homework)' : 'مولد الاختبارات الشاملة'}
              </h2>
              <p className="text-xs text-slate-500">
                يولد أسئلة مخصصة متناسبة مع مستويات الطلاب الفردية (مبتدئ / متوسط / متقدم)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">المسار التدريبي:</label>
              <input
                type="text"
                value={hwCourse}
                onChange={e => setHwCourse(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">الوحدة / الدرس:</label>
              <input
                type="text"
                value={hwUnit}
                onChange={e => setHwUnit(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">مستوى التمايز:</label>
              <select
                value={hwDifficulty}
                onChange={e => setHwDifficulty(e.target.value as any)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              >
                <option value="DIFFERENTIATED">تمايز ذكي (3 مستويات تلقائية لكل طالب)</option>
                <option value="BEGINNER">مستوى تأسيسي</option>
                <option value="INTERMEDIATE">مستوى تطبيقي</option>
                <option value="ADVANCED">مستوى تحدي متقدم</option>
              </select>
            </div>
          </div>

          {/* Generated Question Preview */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <span className="text-xs font-black text-slate-800 block">معاينة الأسئلة المولدة:</span>
            
            <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-violet-800">السؤال 1 (MCQ): مفاهيم الوراثة في البرمجة الكائنية</span>
                <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded">مستوى الطلاب المبتدئين</span>
              </div>
              <p className="text-slate-700 font-sans" dir="ltr">
                Which keyword in Python allows a subclass to invoke methods from its parent superclass?
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 font-sans" dir="ltr">
                <span>[A] super()</span>
                <span>[B] parent()</span>
                <span>[C] inherit()</span>
                <span>[D] base()</span>
              </div>
            </div>

            <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-violet-800">السؤال 2 (Code Sandbox): بناء فئة مخصصة</span>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">مستوى الطلاب المتقدمين</span>
              </div>
              <p className="text-slate-700">
                اكتب فئة باسم <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">BankAccount</code> مع دعم خاصية الإيداع والسحب ومعالجة استثناء الرصيد غير الكافي.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. AI GRADER & AST CODE ANALYZER */}
      {/* ========================================================================= */}
      {activeTab === 'AI_GRADER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-900">كود الطالب المُرسل للفحص</h3>
              <span className="text-[10px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded">بايثون 3</span>
            </div>
            <textarea
              value={studentCodeSubmission}
              onChange={e => setStudentCodeSubmission(e.target.value)}
              rows={9}
              className="w-full p-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl focus:outline-none"
              dir="ltr"
            />
            <button
              onClick={() => confetti({ particleCount: 30, spread: 60 })}
              className="w-full py-2 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              إعادة التحليل واستخراج Rubric التقييم
            </button>
          </div>

          {gradingResult && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-black text-slate-900">تقرير المصحح الذكي</span>
                <span className="text-sm font-black text-emerald-700 bg-emerald-50 px-3 py-0.5 rounded-full border border-emerald-200">
                  الدرجة: {gradingResult.score} / 100
                </span>
              </div>

              {/* Rubric Breakdown */}
              <div className="space-y-2">
                {gradingResult.rubricBreakdown.map((r, i) => (
                  <div key={i} className="p-2 bg-slate-50 rounded border border-slate-200 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>{r.criteria}</span>
                      <span className="text-violet-700">{r.pointsEarned} / {r.maxPoints}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{r.comment}</p>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900">
                💡 <strong>التوجيه التربوي للطالب (بدون كشف الحل كاملاً):</strong>
                <p className="mt-1">{gradingResult.pedagogicalHintArabic}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. AI STUDENT MENTOR */}
      {/* ========================================================================= */}
      {activeTab === 'STUDENT_MENTOR' && (
        <div className="max-w-3xl mx-auto bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="w-10 h-10 rounded-full bg-violet-700 text-white flex items-center justify-center font-bold">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">المرشد الطلابي الذكي (Nagah AI Mentor)</h2>
              <p className="text-xs text-slate-500">يقدم توصيات فردية مبنية على سجل الطالب ونتائج معامل البرمجة واللغات</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2">
              <span className="text-xs font-black text-emerald-900 block">✨ ما أتقنه الطالب بجدارة:</span>
              <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                <li>هياكل البيانات الأساسية ومصفوفات بايثون</li>
                <li>تصميم الواجهات بلغة HTML/Tailwind</li>
                <li>النطق السليم للمصطلحات التقنية في معمل اللغات (92%)</li>
              </ul>
            </div>

            <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200 space-y-2">
              <span className="text-xs font-black text-amber-900 block">🎯 مجالات تحتاج تركيزاً هذا الأسبوع:</span>
              <ul className="text-xs text-amber-800 space-y-1 list-disc list-inside">
                <li>التعامل مع البرمجة غير المتزامنة (Async/Await)</li>
                <li>زيادة سرعة الكتابة الإملائية في تدريبات الاستماع</li>
              </ul>
            </div>
          </div>

          <div className="p-3.5 bg-slate-900 text-white rounded-xl text-xs space-y-2">
            <span className="font-bold text-amber-400 block">خطة العمل المقترحة للأيام القادمة:</span>
            <div className="flex items-center justify-between p-2 bg-slate-800 rounded">
              <span>1. إكمال تمرين Concurrency في معمل البرمجة</span>
              <span className="text-violet-400 font-bold">+50 XP</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-slate-800 rounded">
              <span>2. جلسة محادثة لمدة 5 دقائق مع AI Mentor في معمل اللغات</span>
              <span className="text-violet-400 font-bold">+30 XP</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
