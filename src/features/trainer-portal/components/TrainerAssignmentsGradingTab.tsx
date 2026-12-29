import React, { useState } from 'react';
import { 
  FileText, 
  Plus, 
  Sparkles, 
  Code2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Send, 
  Eye, 
  ThumbsUp, 
  Star, 
  BookOpen,
  Calendar,
  Check,
  RotateCcw
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface AssignmentItem {
  id: string;
  title: string;
  courseTitle: string;
  dueDate: string;
  rewardPoints: number;
  totalSubmissions: number;
  gradedCount: number;
  description: string;
}

interface SubmissionItem {
  id: string;
  assignmentId: string;
  studentCode: string;
  studentName: string;
  submittedAt: string;
  codeSnippet: string;
  language: string;
  grade?: number;
  feedback?: string;
  status: 'PENDING' | 'GRADED';
  aiSuggestedGrade?: number;
  aiFeedbackSummary?: string;
}

export const TrainerAssignmentsGradingTab: React.FC = () => {
  const { showToast, celebrate, success } = useToast();

  const [isCreatingAssignment, setIsCreatingAssignment] = useState(false);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>('sub-1');
  const [isAiGradingRunning, setIsAiGradingRunning] = useState(false);

  // New assignment form state
  const [newTitle, setNewTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState('2026-09-08');
  const [newPoints, setNewPoints] = useState(50);
  const [newDesc, setNewDesc] = useState('');

  // Active Assignments
  const [assignments, setAssignments] = useState<AssignmentItem[]>([
    {
      id: 'asg-1',
      title: 'تحدي خوارزمية البحث الثنائي (Binary Search Implementation)',
      courseTitle: 'بايثون والذكاء الاصطناعي (مجموعة A)',
      dueDate: '2026-09-05',
      rewardPoints: 50,
      totalSubmissions: 16,
      gradedCount: 14,
      description: 'كتابة دالة في بايثون تستقبل قائمة مرتبة وتبحث عن العنصر المطلوب باستخدام مؤشرين (low, high) مع معالجة حالات عدم وجود العنصر.'
    },
    {
      id: 'asg-2',
      title: 'بناء واجهة حاسبة رسومية باستخدام Tkinter / CustomTkinter',
      courseTitle: 'بايثون والذكاء الاصطناعي (مجموعة A)',
      dueDate: '2026-09-12',
      rewardPoints: 75,
      totalSubmissions: 8,
      gradedCount: 2,
      description: 'تصميم أزرار العمليات الحسابية وشاشة عرض النتائج مع دعم العمليات المتتالية ومعالجة القسمة على الصفر.'
    }
  ]);

  // Submissions Data
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([
    {
      id: 'sub-1',
      assignmentId: 'asg-1',
      studentCode: 'ST-201',
      studentName: 'أحمد محمود العطار',
      submittedAt: 'اليوم 09:30 ص',
      language: 'python',
      codeSnippet: `def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    
    while low <= high:
        mid = (low + high) // 2
        guess = arr[mid]
        
        if guess == target:
            return mid
        elif guess > target:
            high = mid - 1
        else:
            low = mid + 1
            
    return -1

# تجربة الكود
numbers = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
result = binary_search(numbers, 23)
print(f"العنصر موجود في الفهرس: {result}")`,
      status: 'PENDING',
      grade: 95,
      feedback: 'كود ممتاز ونظيف جداً يا أحمد، معالجة دقيقة لشرطي التقسيم ونقطة التوقف.'
    },
    {
      id: 'sub-2',
      assignmentId: 'asg-1',
      studentCode: 'ST-203',
      studentName: 'رفيف محمد رمضان',
      submittedAt: 'أمس 08:15 م',
      language: 'python',
      codeSnippet: `def search_item(arr, x):
    l, r = 0, len(arr) - 1
    while l <= r:
        m = (l + r) // 2
        if arr[m] == x:
            return m
        if arr[m] < x:
            l = m + 1
        else:
            r = m - 1
    return None`,
      status: 'GRADED',
      grade: 100,
      feedback: 'إجابة نموذجية مختصرة وتسمية واضحة للمتغيرات! أحسنتِ يا رفيف ⭐',
      aiSuggestedGrade: 100,
      aiFeedbackSummary: 'خوارزمية صحيحة 100% بدون أي تسريبات للذاكرة وتعقيد زمني مثالي O(log n).'
    }
  ]);

  const activeSubmission = submissions.find(s => s.id === selectedSubmissionId) || submissions[0];

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newAsg: AssignmentItem = {
      id: `asg-${Date.now()}`,
      title: newTitle,
      courseTitle: 'بايثون والذكاء الاصطناعي',
      dueDate: newDueDate,
      rewardPoints: Number(newPoints),
      totalSubmissions: 0,
      gradedCount: 0,
      description: newDesc || 'لا يوجد وصف إضافي.'
    };

    setAssignments(prev => [newAsg, ...prev]);
    setIsCreatingAssignment(false);
    setNewTitle('');
    setNewDesc('');
    celebrate('📝 تم إنشاء ونشر التكليف الجديد لجميع المتدربين بنجاح!');
  };

  const handleRunAiGrading = () => {
    if (!activeSubmission) return;
    setIsAiGradingRunning(true);

    setTimeout(() => {
      setIsAiGradingRunning(false);
      setSubmissions(prev => prev.map(s => {
        if (s.id === activeSubmission.id) {
          return {
            ...s,
            aiSuggestedGrade: 96,
            aiFeedbackSummary: 'الكود مطابق للمطلوب بنسبة 100%. التسميات معيارية وفق PEP8، واستخدام مؤشرات low/high سليم بدون حلقات لا نهائية.'
          };
        }
        return s;
      }));
      celebrate('🤖 تم تحليل الكود واقتراح الدرجة والملاحظات عبر محرك الذكاء الاصطناعي!');
    }, 900);
  };

  const handleSaveGrade = (grade: number, feedback: string) => {
    setSubmissions(prev => prev.map(s => {
      if (s.id === activeSubmission.id) {
        return {
          ...s,
          grade,
          feedback,
          status: 'GRADED'
        };
      }
      return s;
    }));
    celebrate(`✅ تم رصد درجة (${grade}/100) للمتدرب (${activeSubmission.studentName}) وإرسال إشعار فوري لولي أمره!`);
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Assignment Creator Trigger */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span>إدارة وتصحيح التكليفات والواجبات المعملية (AI Grading Hub)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            إنشاء الواجبات، مراجعة كود المتدربين في المتصفح، والمساعدة الذكية في التصحيح
          </p>
        </div>

        <button
          onClick={() => setIsCreatingAssignment(!isCreatingAssignment)}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
        >
          <Plus className="w-4 h-4" />
          <span>{isCreatingAssignment ? 'إلغاء' : 'إنشاء تكليف جديد +'}</span>
        </button>
      </div>

      {/* New Assignment Creator Form */}
      {isCreatingAssignment && (
        <form onSubmit={handleCreateAssignment} className="bg-slate-900 border-2 border-indigo-500/50 rounded-3xl p-6 shadow-2xl space-y-4 animate-in fade-in">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs border-b border-slate-800 pb-3">
            <Plus className="w-4 h-4" />
            <span>منشئ التكليفات المعملية السريع</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-300 mb-1">عنوان التكليف:</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="مثال: تطبيق خوارزمية الفرز السريع (Quick Sort)"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">الموعد النهائي للتسليم:</label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">نقاط التميز المستحقة (XP):</label>
            <input
              type="number"
              value={newPoints}
              onChange={(e) => setNewPoints(Number(e.target.value))}
              className="w-full sm:w-48 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">تفاصيل ومخرجات التكليف:</label>
            <textarea
              rows={3}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="اكتب التعليمات والشروط أو كود البداية المطلوب من المتدربين إكماله..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCreatingAssignment(false)}
              className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black cursor-pointer shadow-md shadow-emerald-600/30"
            >
              نشر التكليف فوراً 🚀
            </button>
          </div>
        </form>
      )}

      {/* Main Review & Grading Area: Split Screen (Submissions List vs Inline Code Viewer & AI Grader) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Column: Submissions Queue */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-300">قائمة تسليمات المتدربين:</h4>
            <span className="text-[10px] text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
              {submissions.filter(s => s.status === 'PENDING').length} بانتظار الاعتماد
            </span>
          </div>

          <div className="space-y-2">
            {submissions.map(sub => {
              const isSelected = selectedSubmissionId === sub.id;
              return (
                <div
                  key={sub.id}
                  onClick={() => setSelectedSubmissionId(sub.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-slate-900 border-indigo-500 shadow-lg ring-1 ring-indigo-500/40'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-indigo-400 bg-indigo-950 px-1.5 py-0.5 rounded">
                      {sub.studentCode}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      sub.status === 'GRADED'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                    }`}>
                      {sub.status === 'GRADED' ? `تم الرصد (${sub.grade}%) ✓` : 'قيد المراجعة ⏱️'}
                    </span>
                  </div>

                  <strong className="text-xs text-white block">{sub.studentName}</strong>
                  <span className="text-[10px] text-slate-400 block">وقت التسليم: {sub.submittedAt}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Code Viewer & AI Grading Panel */}
        <div className="lg:col-span-2 space-y-4">
          {activeSubmission ? (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
              
              {/* Submission Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded">
                      {activeSubmission.studentCode}
                    </span>
                    <h4 className="text-sm font-black text-white">{activeSubmission.studentName}</h4>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    تسليم تكليف: خوارزمية البحث الثنائي • تم التسليم: {activeSubmission.submittedAt}
                  </p>
                </div>

                {/* AI Grader Trigger */}
                <button
                  onClick={handleRunAiGrading}
                  disabled={isAiGradingRunning}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-purple-600/30"
                >
                  <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
                  <span>{isAiGradingRunning ? 'جارٍ تحليل الكود بالذكاء الاصطناعي...' : 'تحليل وتصحيح ذكي (AI) 🤖'}</span>
                </button>
              </div>

              {/* Inline Code Viewer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1.5 text-indigo-300 font-mono">
                    <Code2 className="w-4 h-4" />
                    <span>محرر الكود البرمجي المرفوع (Python):</span>
                  </span>
                  <span className="text-[10px] text-slate-500">معاينة مباشرة في المتصفح</span>
                </div>

                <pre className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed text-left" dir="ltr">
                  {activeSubmission.codeSnippet}
                </pre>
              </div>

              {/* AI Suggestion Box */}
              {activeSubmission.aiFeedbackSummary && (
                <div className="p-4 bg-purple-950/20 border border-purple-500/30 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-purple-300 font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>تقرير المحلل الذكي (Gemini AI Grader):</span>
                    </span>
                    <span className="text-amber-400 font-mono font-bold">
                      الدرجة المقترحة: {activeSubmission.aiSuggestedGrade}/100
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[11px]">
                    {activeSubmission.aiFeedbackSummary}
                  </p>
                </div>
              )}

              {/* Grading Form Controls */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300">رصد الدرجة المستحقة (من 100):</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={activeSubmission.grade || 95}
                      id="grade-input"
                      className="mt-1 w-32 bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-sm text-emerald-400 font-mono font-black focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex-1 sm:mr-4">
                    <label className="block text-xs font-bold text-slate-300">الملاحظات التوجيهية للطالب:</label>
                    <input
                      type="text"
                      defaultValue={activeSubmission.feedback || 'أداء متميز وتطبيق دقيق للخوارزمية!'}
                      id="feedback-input"
                      className="mt-1 w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const gEl = document.getElementById('grade-input') as HTMLInputElement;
                      const fEl = document.getElementById('feedback-input') as HTMLInputElement;
                      handleSaveGrade(Number(gEl?.value || 95), fEl?.value || '');
                    }}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-600/30"
                  >
                    <Check className="w-4 h-4" />
                    <span>اعتماد الدرجة وإشعار الطالب فورياً ✓</span>
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="p-12 text-center text-slate-400">
              اختر تسليماً من القائمة لمراجعته
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
