import React, { useState } from 'react';
import { 
  Award, 
  Plus, 
  Clock, 
  CheckCircle2, 
  HelpCircle, 
  FileSpreadsheet, 
  Zap, 
  Download, 
  Sparkles, 
  Trash2, 
  PieChart,
  Users
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useToast } from '../../../core/notifications/ToastContext';

interface ExamQuestion {
  id: string;
  type: 'MCQ' | 'TRUE_FALSE' | 'ESSAY';
  text: string;
  options?: string[];
  correctOptionIndex?: number;
  points: number;
}

interface ExamItem {
  id: string;
  title: string;
  courseTitle: string;
  durationMinutes: number;
  passingScore: number; // e.g. 60%
  totalQuestions: number;
  questions: ExamQuestion[];
  isPublished: boolean;
}

interface ExamResultRecord {
  studentCode: string;
  studentName: string;
  score: number; // out of 100
  timeSpent: string;
  status: 'PASSED' | 'FAILED';
  submittedAt: string;
}

export const TrainerExamsAssessmentTab: React.FC = () => {
  const { showToast, celebrate } = useToast();

  const [isCreatingExam, setIsCreatingExam] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState('ex-1');

  // Exam Form
  const [examTitle, setExamTitle] = useState('');
  const [duration, setDuration] = useState(30);
  const [passingScore, setPassingScore] = useState(60);

  const [questions, setQuestions] = useState<ExamQuestion[]>([
    {
      id: 'q-1',
      type: 'MCQ',
      text: 'ما هو التعقيد الزمني (Time Complexity) لخوارزمية البحث الثنائي في أفضل الحالات؟',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
      correctOptionIndex: 0,
      points: 5
    },
    {
      id: 'q-2',
      type: 'TRUE_FALSE',
      text: 'تتطلب خوارزمية البحث الثنائي أن تكون المصفوفة مرتبة مسبقاً للعمل بشكل صحيح.',
      options: ['صح', 'خطأ'],
      correctOptionIndex: 0,
      points: 5
    },
    {
      id: 'q-3',
      type: 'ESSAY',
      text: 'اشرح باختصار الفرق الجوهري بين البحث الخطي (Linear Search) والبحث الثنائي (Binary Search).',
      points: 10
    }
  ]);

  const [exams, setExams] = useState<ExamItem[]>([
    {
      id: 'ex-1',
      title: 'اختبار منتصف الدورة: الخوارزميات وبايثون',
      courseTitle: 'بايثون والذكاء الاصطناعي (مجموعة A)',
      durationMinutes: 30,
      passingScore: 60,
      totalQuestions: 3,
      questions,
      isPublished: true
    },
    {
      id: 'ex-2',
      title: 'الاختبار الأسبوعي 04: القوائم وهياكل البيانات',
      courseTitle: 'بايثون والذكاء الاصطناعي (مجموعة A)',
      durationMinutes: 15,
      passingScore: 70,
      totalQuestions: 5,
      questions: [],
      isPublished: false
    }
  ]);

  // Results Records
  const [results, setResults] = useState<ExamResultRecord[]>([
    {
      studentCode: 'ST-201',
      studentName: 'أحمد محمود العطار',
      score: 95,
      timeSpent: '18 دقيقة',
      status: 'PASSED',
      submittedAt: 'اليوم 10:20 ص'
    },
    {
      studentCode: 'ST-202',
      studentName: 'مرام محمد رمضان بخيت',
      score: 90,
      timeSpent: '22 دقيقة',
      status: 'PASSED',
      submittedAt: 'اليوم 10:25 ص'
    },
    {
      studentCode: 'ST-203',
      studentName: 'رفيف محمد رمضان بخيت',
      score: 100,
      timeSpent: '14 دقيقة',
      status: 'PASSED',
      submittedAt: 'اليوم 10:16 ص'
    },
    {
      studentCode: 'ST-204',
      studentName: 'لين محمد رمضان بخيت',
      score: 75,
      timeSpent: '28 دقيقة',
      status: 'PASSED',
      submittedAt: 'اليوم 10:30 ص'
    },
    {
      studentCode: 'ST-205',
      studentName: 'نيروز محمد صلاح',
      score: 85,
      timeSpent: '20 دقيقة',
      status: 'PASSED',
      submittedAt: 'اليوم 10:22 ص'
    },
    {
      studentCode: 'ST-206',
      studentName: 'ياسين أحمد حسين',
      score: 55,
      timeSpent: '29 دقيقة',
      status: 'FAILED',
      submittedAt: 'اليوم 10:31 ص'
    }
  ]);

  const activeExam = exams.find(e => e.id === selectedExamId) || exams[0];

  const handleLaunchKahootQuiz = () => {
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    celebrate('🚀 تم إطلاق تحدي السرعة التفاعلي (Kahoot Mode) على جميع شاشات المعمل!');
  };

  const handleExportResultsExcel = () => {
    const headers = 'الكود,اسم المتدرب,الدرجة (من 100),الوقت المستغرق,حالة الاجتياز,وقت التسليم\n';
    const rows = results.map(r => 
      `"${r.studentCode}","${r.studentName}","${r.score}%","${r.timeSpent}","${r.status === 'PASSED' ? 'ناجح' : 'راسب'}","${r.submittedAt}"`
    ).join('\n');

    const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `نتائج_اختبار_${activeExam.title}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    celebrate('📊 تم تصدير كشف الدرجات والنتائج بتنسيق Excel بنجاح!');
  };

  const handleAddQuestion = (type: 'MCQ' | 'TRUE_FALSE' | 'ESSAY') => {
    const newQ: ExamQuestion = {
      id: `q-${Date.now()}`,
      type,
      text: type === 'MCQ' ? 'سؤال اختيار من متعدد جديد...' : type === 'TRUE_FALSE' ? 'سؤال صح وخطأ جديد...' : 'سؤال مقالي جديد...',
      options: type === 'MCQ' ? ['الخيار 1', 'الخيار 2', 'الخيار 3', 'الخيار 4'] : type === 'TRUE_FALSE' ? ['صح', 'خطأ'] : undefined,
      correctOptionIndex: 0,
      points: 5
    };
    setQuestions(prev => [...prev, newQ]);
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) return;

    const newEx: ExamItem = {
      id: `ex-${Date.now()}`,
      title: examTitle,
      courseTitle: 'بايثون والذكاء الاصطناعي',
      durationMinutes: duration,
      passingScore,
      totalQuestions: questions.length,
      questions,
      isPublished: true
    };

    setExams(prev => [newEx, ...prev]);
    setIsCreatingExam(false);
    setExamTitle('');
    celebrate('🧪 تم حفظ ونشر الاختبار الإلكتروني بنجاح!');
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Speed Challenge Actions */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-400" />
            <span>بنك الأسئلة والاختبارات التفاعلية (Assessment Hub)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            بناء الاختبارات الإلكترونية، إدارة بنك الأسئلة، وتحليل النتائج الفوري
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleLaunchKahootQuiz}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            <Zap className="w-4 h-4 fill-slate-950" />
            <span>إطلاق مسابقة السرعة الحية (Kahoot) ⚡</span>
          </button>

          <button
            onClick={() => setIsCreatingExam(!isCreatingExam)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
          >
            <Plus className="w-4 h-4" />
            <span>{isCreatingExam ? 'إلغاء' : 'إنشاء اختبار جديد +'}</span>
          </button>
        </div>
      </div>

      {/* Online Exam Builder Form */}
      {isCreatingExam && (
        <form onSubmit={handleSaveExam} className="bg-slate-900 border-2 border-purple-500/50 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-purple-400 font-bold text-xs flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>منشئ الاختبارات الإلكترونية وبنك الأسئلة</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">عنوان الاختبار:</label>
              <input
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="مثال: الاختبار الفصلي لمفاهيم بايثون"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">مدة الاختبار (بالدقائق):</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">نسبة النجاح المطلوبة (%):</label>
              <input
                type="number"
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-emerald-400 font-mono font-bold focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Question Builder Area */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white">الأسئلة المدرجة في الاختبار ({questions.length}):</h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddQuestion('MCQ')}
                  className="px-2.5 py-1 bg-purple-600/20 text-purple-300 border border-purple-500/30 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  + اختيار من متعدد
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('TRUE_FALSE')}
                  className="px-2.5 py-1 bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  + صح وخطأ
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('ESSAY')}
                  className="px-2.5 py-1 bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  + مقالي
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div key={q.id} className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-purple-300 font-bold">سؤال {idx + 1} ({q.type})</span>
                    <button
                      type="button"
                      onClick={() => setQuestions(prev => prev.filter(item => item.id !== q.id))}
                      className="text-rose-400 hover:text-rose-300 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={q.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuestions(prev => prev.map(item => item.id === q.id ? { ...item, text: val } : item));
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsCreatingExam(false)}
              className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black cursor-pointer shadow-md"
            >
              حفظ ونشر الاختبار 🚀
            </button>
          </div>
        </form>
      )}

      {/* Results Analytics & Export Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-bold text-purple-400 block">{activeExam.courseTitle}</span>
            <h4 className="text-base font-black text-white">{activeExam.title}</h4>
            <span className="text-xs text-slate-400">
              نسبة الاجتياز الإجمالية: 83.3% • متوسط الدرجات: 83.3/100
            </span>
          </div>

          <button
            onClick={handleExportResultsExcel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تصدير كشف الدرجات إكسيل (Excel) 📥</span>
          </button>
        </div>

        {/* Results Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] font-bold">
                <th className="pb-3 pr-2">المتدرب</th>
                <th className="pb-3 text-center">الدرجة المحققة</th>
                <th className="pb-3 text-center">الوقت المستغرق</th>
                <th className="pb-3 text-center">حالة النتيجة</th>
                <th className="pb-3 text-left pl-2">توقيت التسليم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {results.map((res, i) => (
                <tr key={i} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-indigo-400 bg-indigo-950 px-1.5 py-0.5 rounded">
                        {res.studentCode}
                      </span>
                      <strong className="text-white text-xs">{res.studentName}</strong>
                    </div>
                  </td>

                  <td className="py-3.5 text-center font-mono font-bold">
                    <span className={`text-sm ${res.score >= 85 ? 'text-emerald-400' : res.score >= 60 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {res.score}%
                    </span>
                  </td>

                  <td className="py-3.5 text-center font-mono text-slate-400">
                    {res.timeSpent}
                  </td>

                  <td className="py-3.5 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      res.status === 'PASSED'
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                    }`}>
                      {res.status === 'PASSED' ? 'ناجح ✓' : 'لم يجتز ✖'}
                    </span>
                  </td>

                  <td className="py-3.5 text-left pl-2 text-slate-400 font-mono text-[11px]">
                    {res.submittedAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
