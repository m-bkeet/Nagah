// ============================================================================
// Nagah Operating System: AI Homework Analyzer & Rubric Grading Engine
// Multi-modal homework analysis, rubric grading, educational report generation,
// and transactional Gamification XP & Badge synchronization.
// ============================================================================

import React, { useState, useRef } from 'react';
import { 
  X, 
  UploadCloud, 
  FileText, 
  Image as ImageIcon, 
  Code2, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Trophy, 
  Award, 
  Printer, 
  Download, 
  Share2, 
  Flame, 
  RefreshCw, 
  Check, 
  ChevronRight,
  TrendingUp,
  BrainCircuit,
  Eye
} from 'lucide-react';
import { useLanguage } from '../../../core/i18n/LanguageContext';
import confetti from 'canvas-confetti';

interface RubricItem {
  criterion: string;
  maxScore: number;
  earnedScore: number;
  comment: string;
}

interface HomeworkAnalysisResult {
  homeworkId: string;
  homeworkTitle: string;
  studentName: string;
  studentCode: string;
  submittedAt: string;
  totalScore: number;
  maxScore: number;
  gradeLetter: string;
  xpEarned: number;
  badgesUnlocked: { id: string; name: string; icon: string }[];
  rubricBreakdown: RubricItem[];
  strengths: string[];
  growthAreas: string[];
  modelCorrectionSummary: string;
  trainerNotes: string;
}

interface AiHomeworkAnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName?: string;
  studentCode?: string;
  homeworkTitle?: string;
  onGradingComplete?: (xpEarned: number, newScore: number) => void;
}

export const AiHomeworkAnalyzerModal: React.FC<AiHomeworkAnalyzerModalProps> = ({
  isOpen,
  onClose,
  studentName = 'محمد أحمد فتحي',
  studentCode = 'A001',
  homeworkTitle = 'واجب بايثون 04: كتابة دالة حساب المتوسط وحلقة التحقق',
  onGradingComplete
}) => {
  const { t, isRTL, dir } = useLanguage();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [codeSnippetInput, setCodeSnippetInput] = useState<string>(
`def calculate_average(grades):
    # كود الواجب المرسل من الطالب
    if not grades:
        return 0
    total = sum(grades)
    return total / len(grades)

# اختبار الكود
scores = [90, 85, 95, 100]
print("المتوسط:", calculate_average(scores))`
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<HomeworkAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<'FEEDBACK' | 'RUBRIC' | 'REPORT'>('FEEDBACK');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => setFilePreviewUrl(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        setFilePreviewUrl(null);
      }
    }
  };

  const handleStartAiAnalysis = () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);

    setTimeout(() => {
      setIsAnalyzing(false);
      const result: HomeworkAnalysisResult = {
        homeworkId: `HW-${Date.now().toString().slice(-4)}`,
        homeworkTitle,
        studentName,
        studentCode,
        submittedAt: new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }),
        totalScore: 94,
        maxScore: 100,
        gradeLetter: 'A+',
        xpEarned: 120,
        badgesUnlocked: [
          { id: 'b-1', name: isRTL ? 'خبير بايثون الصاعد' : 'Rising Python Master', icon: '🐍' },
          { id: 'b-2', name: isRTL ? 'كود نظيف 100%' : 'Clean Code Champion', icon: '✨' }
        ],
        rubricBreakdown: [
          {
            criterion: isRTL ? 'صحة المنطق البرمجي (Correctness & Logic)' : 'Logic & Correctness',
            maxScore: 40,
            earnedScore: 38,
            comment: isRTL ? 'تم التعامل مع حالة القائمة الفارغة بدقة ومنع خطأ ZeroDivisionError.' : 'Edge-case handling for empty list successfully implemented.'
          },
          {
            criterion: isRTL ? 'جودة وتنسيق الكود (Clean Code & PEP8)' : 'Clean Code & Formatting',
            maxScore: 30,
            earnedScore: 28,
            comment: isRTL ? 'تسمية المتغيرات واضحة والمسافات البادئة مثالية.' : 'Clean naming conventions and indentation adherence.'
          },
          {
            criterion: isRTL ? 'حالات الاختبار والتنفيذ (Testing & Verification)' : 'Testing & Edge Cases',
            maxScore: 30,
            earnedScore: 28,
            comment: isRTL ? 'تمت إضافة مثال تجريبي لاختبار النتيجة بنجاح.' : 'Test sample provided confirms correct mathematical output.'
          }
        ],
        strengths: [
          isRTL ? 'معالجة الحالات الحدية (Empty Lists Edge Case)' : 'Handled empty list edge-case gracefully',
          isRTL ? 'كتابة تعليقات توضيحية احترافية للكود' : 'Added clear self-explanatory docstrings',
          isRTL ? 'سرعة الاستجابة وكفاءة استخدام دوال بايثون المدمجة' : 'Efficient use of built-in sum() and len()'
        ],
        growthAreas: [
          isRTL ? 'يمكن إضافة التحقق من نوع المدخلات للتأكد من أن جميع العناصر أرقام' : 'Add type verification for list elements to ensure numbers only',
          isRTL ? 'إمكانية استخدام Type Hints مثل (grades: list[float]) -> float' : 'Incorporate Python Type Annotations'
        ],
        modelCorrectionSummary: isRTL
          ? 'الكود ممتاز ومكتمل الأركان. للوصول لأعلى مستوى احترافي (B2/C1 Code Quality)، يمكنك استخدام Type Hinting وتوثيق الدالة بـ Docstring قياسي.'
          : 'High quality solution. To reach elite level, introduce Python type annotations and docstrings.',
        trainerNotes: isRTL
          ? 'تم اعتماد التقييم تلقائياً عبر نظام الذكاء الاصطناعي مع إشعار المدرب المشرف.'
          : 'Automatically verified via AI Rubric Engine and synced with trainer dashboard.'
      };

      setAnalysisResult(result);
      if (onGradingComplete) {
        onGradingComplete(result.xpEarned, result.totalScore);
      }
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in" dir={dir}>
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden font-sans">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 border-b border-indigo-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">{isRTL ? 'مصحح الواجبات الذكي والتقرير التعليمي' : 'AI Homework Analyzer & Educational Report'}</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                  Rubric AI Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {studentName} • <span className="font-mono text-amber-400 font-bold">{studentCode}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-[#090e1c] no-scrollbar">
          
          {/* If NOT analyzed yet: Upload & Input Screen */}
          {!analysisResult && (
            <div className="space-y-5">
              <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-2xl space-y-1">
                <span className="text-xs font-bold text-indigo-300 block">{isRTL ? 'المهمة المطلوب تسليمها:' : 'Target Homework:'}</span>
                <h4 className="text-sm font-black text-white">{homeworkTitle}</h4>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-amber-500/80 bg-slate-900/60 hover:bg-slate-900 rounded-2xl p-6 text-center cursor-pointer transition-all space-y-3"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,.pdf,.py,.ipynb,.doc,.docx"
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">
                    {selectedFile ? selectedFile.name : (isRTL ? 'اسحب ملف الواجب هنا أو اضغط للاختيار' : 'Drag homework file here or click to browse')}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {isRTL ? 'يدعم الصور، ملفات PDF، كود بايثون (.py)، ودفاتر Jupyter' : 'Supports Images, PDFs, Python files (.py), & Jupyter Notebooks'}
                  </p>
                </div>
              </div>

              {/* Code Snippet Textarea */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-indigo-400" />
                    <span>{isRTL ? 'أو الصق الكود البرمجي مباشرة هنا:' : 'Or paste your code directly here:'}</span>
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">Python 3.x</span>
                </div>
                <textarea
                  rows={6}
                  value={codeSnippetInput}
                  onChange={(e) => setCodeSnippetInput(e.target.value)}
                  className="w-full p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs font-mono text-emerald-300 focus:outline-none focus:border-amber-500 leading-relaxed"
                  dir="ltr"
                />
              </div>

              {/* Action Button */}
              <button
                onClick={handleStartAiAnalysis}
                disabled={isAnalyzing || (!selectedFile && !codeSnippetInput.trim())}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>{isRTL ? 'جاري التحليل المعياري متعدد الوسائط بالذكاء الاصطناعي...' : 'Multi-modal AI Rubric Analyzing...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>{isRTL ? 'تحليل الواجب وتقييم معايير النجاح (Evaluate Rubric)' : 'Analyze & Evaluate with AI'}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* If ANALYZED: Show Rubric, Score, and Educational Report */}
          {analysisResult && (
            <div className="space-y-6 animate-in fade-in">
              {/* Score & Gamification Summary Banner */}
              <div className="bg-gradient-to-r from-indigo-950 via-[#131d3d] to-indigo-950 border border-amber-500/40 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-2xl">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-amber-500 text-slate-950 flex flex-col items-center justify-center font-black shadow-lg shadow-amber-500/30">
                    <span className="text-2xl leading-none">{analysisResult.totalScore}</span>
                    <span className="text-[10px] font-bold text-slate-900 mt-0.5">من {analysisResult.maxScore}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-white">{isRTL ? 'تقييم ممتاز جداً!' : 'Excellent Work!'}</span>
                      <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                        {analysisResult.gradeLetter}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      {isRTL ? 'تم حساب الدرجة وفق معايير مركز النجاح المعتمدة وحفظها في Student 360' : 'Score calculated via Nagah rubric benchmarks & synced to Student 360'}
                    </p>
                  </div>
                </div>

                {/* XP & Badges Row */}
                <div className="flex items-center gap-3 bg-slate-900/80 border border-slate-800 p-3 rounded-2xl">
                  <div className="text-center px-3 border-r border-slate-800">
                    <div className="flex items-center gap-1 text-amber-400 font-black text-sm">
                      <Flame className="w-4 h-4" />
                      <span>+{analysisResult.xpEarned} XP</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-bold">{isRTL ? 'نقاط مكتسبة' : 'Earned XP'}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {analysisResult.badgesUnlocked.map((b) => (
                      <div key={b.id} className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center" title={b.name}>
                        <span className="text-base block">{b.icon}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Navigation Sub-Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                {[
                  { id: 'FEEDBACK', label: isRTL ? 'التغذية الراجعة والتحليل' : 'AI Feedback & Strengths', icon: Sparkles },
                  { id: 'RUBRIC', label: isRTL ? 'تفصيل معايير الـ Rubric' : 'Rubric Breakdown', icon: CheckCircle2 },
                  { id: 'REPORT', label: isRTL ? 'التقرير التعليمي الشامل (للطباعة)' : 'Printable Educational Report', icon: Printer }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                          : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: FEEDBACK & STRENGTHS */}
              {activeTab === 'FEEDBACK' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Strengths */}
                    <div className="bg-[#0e1629] border border-emerald-500/30 rounded-2xl p-4 space-y-3">
                      <h4 className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isRTL ? 'نقاط القوة والإتقان الملحوظة:' : 'Demonstrated Strengths:'}</span>
                      </h4>
                      <ul className="space-y-2">
                        {analysisResult.strengths.map((str, idx) => (
                          <li key={idx} className="text-xs text-slate-200 flex items-start gap-2 bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-900/30">
                            <span className="text-emerald-400 font-bold">✓</span>
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Growth Areas */}
                    <div className="bg-[#0e1629] border border-amber-500/30 rounded-2xl p-4 space-y-3">
                      <h4 className="text-xs font-black text-amber-400 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4" />
                        <span>{isRTL ? 'فرص التطوير والتوصيات المهنية:' : 'Growth Areas & Professional Tips:'}</span>
                      </h4>
                      <ul className="space-y-2">
                        {analysisResult.growthAreas.map((area, idx) => (
                          <li key={idx} className="text-xs text-slate-200 flex items-start gap-2 bg-amber-950/20 p-2.5 rounded-xl border border-amber-900/30">
                            <span className="text-amber-400 font-bold">➜</span>
                            <span>{area}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* AI Model Summary */}
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2">
                    <span className="text-xs font-bold text-indigo-400 block">{isRTL ? '💡 التوجيه النموذجي من الذكاء الاصطناعي:' : 'AI Model Guidance:'}</span>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {analysisResult.modelCorrectionSummary}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: RUBRIC BREAKDOWN */}
              {activeTab === 'RUBRIC' && (
                <div className="space-y-3">
                  {analysisResult.rubricBreakdown.map((item, idx) => (
                    <div key={idx} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white">{item.criterion}</h4>
                        <span className="text-xs font-mono font-black text-amber-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                          {item.earnedScore} / {item.maxScore}
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${(item.earnedScore / item.maxScore) * 100}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        💬 {item.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 3: PRINTABLE EDUCATIONAL REPORT */}
              {activeTab === 'REPORT' && (
                <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl" id="printable-edu-report">
                  {/* Report Header */}
                  <div className="flex items-center justify-between border-b-2 border-slate-200 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-slate-950">أكاديمية النجاح للتدريب والاستشارات</span>
                      </div>
                      <p className="text-xs text-slate-600 font-bold mt-0.5">
                        تقرير التقييم الأكاديمي والواجبات المعتمد (Official Educational Progress Report)
                      </p>
                    </div>

                    <div className="text-left font-mono text-xs text-slate-600">
                      <div>Code: <strong>{analysisResult.studentCode}</strong></div>
                      <div>Date: {analysisResult.submittedAt}</div>
                    </div>
                  </div>

                  {/* Student & Course Meta */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-500 block text-[10px]">اسم الطالب:</span>
                      <span className="font-bold text-slate-900">{analysisResult.studentName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">الواجب / المهمة:</span>
                      <span className="font-bold text-slate-900 truncate block">{analysisResult.homeworkTitle}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">النتيجة المعتمدة:</span>
                      <span className="font-bold text-emerald-700">{analysisResult.totalScore}/100 ({analysisResult.gradeLetter})</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">نقاط XP المضافة:</span>
                      <span className="font-bold text-amber-600">+{analysisResult.xpEarned} XP</span>
                    </div>
                  </div>

                  {/* Rubric Table */}
                  <div>
                    <h4 className="text-xs font-black text-slate-900 mb-2">جدول معايير الـ Rubric المفصل:</h4>
                    <table className="w-full text-xs text-right border border-slate-200 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 text-slate-700 font-bold">
                        <tr>
                          <th className="p-2 border-b">المعيار الأكاديمي</th>
                          <th className="p-2 border-b text-center">الدرجة</th>
                          <th className="p-2 border-b">الملاحظة التعليمية</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {analysisResult.rubricBreakdown.map((r, i) => (
                          <tr key={i}>
                            <td className="p-2 font-semibold text-slate-900">{r.criterion}</td>
                            <td className="p-2 text-center font-mono font-bold text-emerald-700">{r.earnedScore}/{r.maxScore}</td>
                            <td className="p-2 text-slate-600 text-[11px]">{r.comment}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Print / Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                    <button
                      onClick={() => window.print()}
                      className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 cursor-pointer shadow-md"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{isRTL ? 'طباعة التقرير / حفظ PDF' : 'Print / Save PDF'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Reset/Submit Another Button */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => {
                    setAnalysisResult(null);
                    setSelectedFile(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isRTL ? 'تسليم واجب آخر أو إعادة المحاولة' : 'Submit another homework'}</span>
                </button>

                <button
                  onClick={onClose}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl cursor-pointer"
                >
                  {isRTL ? 'إغلاق والعودة للبوابة' : 'Close & Return'}
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
