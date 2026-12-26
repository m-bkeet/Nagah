import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  HelpCircle,
  Eye,
  Save,
  Sparkles,
  BookOpen,
  Clock,
  Award,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Check,
  RefreshCw,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Exam, ExamQuestion } from '../types';
import { api } from '../services/api';
import { extractQuestionSourceMeta } from '../utils/bilingualExamTranslator';
import {
  ICT_CURRICULUM_DATA,
  SEC2_LESSONS_META,
  buildSec2QuickReviewQuiz,
  getCurriculumExamQuestions,
  getSec2LessonQuestions
} from '../data/ictCurriculumQuestions';

interface ExamQuestionsEditorModalProps {
  exam: Exam;
  isOpen: boolean;
  onClose: () => void;
  onQuestionsUpdated: () => void;
  onLaunchStudentPreview: (exam: Exam) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ExamQuestionsEditorModal: React.FC<ExamQuestionsEditorModalProps> = ({
  exam,
  isOpen,
  onClose,
  onQuestionsUpdated,
  onLaunchStudentPreview,
  showToast
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  // Question Form State (for adding or editing)
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<'mcq' | 'true_false' | 'fill_blanks' | 'short_answer'>('mcq');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [explanation, setExplanation] = useState('');
  const [marks, setMarks] = useState<number>(10);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Exam Meta Settings Edit
  const [isEditingExamMeta, setIsEditingExamMeta] = useState(false);
  const [examTitle, setExamTitle] = useState(exam.title);
  const [durationMinutes, setDurationMinutes] = useState(exam.durationMinutes || 30);
  const [totalMarks, setTotalMarks] = useState(exam.totalMarks || 100);
  const [passingMarks, setPassingMarks] = useState(exam.passingMarks || 60);
  const [instructions, setInstructions] = useState(exam.instructions || '');
  const [isSavingMeta, setIsSavingMeta] = useState(false);

  // Curriculum Fast-Load State
  const [selectedCurriculumId, setSelectedCurriculumId] = useState<string>('ict-primary-6-ar');
  const [selectedSec2Scope, setSelectedSec2Scope] = useState<string>('quick-10');
  const [questionLang, setQuestionLang] = useState<'ar' | 'en' | 'bilingual'>('ar');
  const [questionSource, setQuestionSource] = useState<'curriculum' | 'ai' | 'ministry' | 'manual'>('curriculum');
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && exam) {
      const hint = `${exam.title || ''} ${exam.courseName || ''} ${exam.description || ''}`;
      if (/بكالوريا|بكلوريا|sec2|s2|ثاني ثانوي|crs-796/i.test(hint)) {
        setSelectedCurriculumId('ict-sec2-baccalaureate-en');
      } else if (/أول إعدادي|اول اعدادي|prep1/i.test(hint)) {
        setSelectedCurriculumId('ict-prep-1-ar');
      } else if (/خامس|grade\s*5/i.test(hint)) {
        setSelectedCurriculumId('ict-primary-5-ar');
      } else if (/رابع|grade\s*4/i.test(hint)) {
        setSelectedCurriculumId('ict-primary-4-ar');
      } else {
        setSelectedCurriculumId('ict-primary-6-ar');
      }
      loadQuestions();
      setExamTitle(exam.title);
      setDurationMinutes(exam.durationMinutes || 30);
      setTotalMarks(exam.totalMarks || 100);
      setPassingMarks(exam.passingMarks || 60);
      setInstructions(exam.instructions || '');
    }
  }, [isOpen, exam]);

  const loadQuestions = async () => {
    setIsLoading(true);
    const examHint = `${exam.title || ''} ${exam.courseName || ''} ${exam.description || ''}`.trim() || 'سادس';
    const isLang = /بكالوريا|بكلوريا|لغات|languages|sec2|s2/i.test(examHint);
    try {
      const fetched = await api.getExamQuestions(exam.id).catch(() => []);
      if (Array.isArray(fetched) && fetched.length > 0) {
        setQuestions(fetched);
      } else {
        // Fallback to curriculum questions matched to exam grade
        const initial = getCurriculumExamQuestions(examHint, isLang ? 'en' : 'ar', exam.id);
        setQuestions(initial);
      }
    } catch (e) {
      setQuestions(getCurriculumExamQuestions(examHint, isLang ? 'en' : 'ar', exam.id));
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setEditingQuestionId(null);
    setQuestionText('');
    setQuestionType('mcq');
    setOptions(['', '', '', '']);
    setCorrectAnswer('');
    setKeywordsInput('');
    setExplanation('');
    setMarks(10);
    setIsAddingNew(false);
  };

  const handleStartEdit = (q: ExamQuestion) => {
    const { cleanQuestionText } = extractQuestionSourceMeta(q);
    setEditingQuestionId(q.id);
    setIsAddingNew(false);
    setQuestionText(cleanQuestionText || q.questionText);
    setQuestionType((q.questionType as any) || 'mcq');
    setOptions(q.options && q.options.length > 0 ? [...q.options] : ['', '', '', '']);
    setCorrectAnswer(q.correctAnswer || '');
    setKeywordsInput(Array.isArray(q.keywords) ? q.keywords.join(', ') : '');
    setExplanation(q.explanation || '');
    setMarks(q.marks || 10);
    requestAnimationFrame(() => {
      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const handleSaveQuestion = async () => {
    if (!questionText.trim()) {
      showToast('يرجى كتابة نص السؤال', 'error');
      return;
    }

    if (questionType === 'mcq') {
      const validOpts = options.filter(o => o.trim().length > 0);
      if (validOpts.length < 2) {
        showToast('يرجى إدخال خيارين على الأقل لسؤال الاختيار من متعدد', 'error');
        return;
      }
      if (!correctAnswer.trim()) {
        showToast('يرجى تحديد الإجابة الصحيحة من الخيارات', 'error');
        return;
      }
    }

    if (questionType === 'true_false' && !correctAnswer.trim()) {
      showToast('يرجى تحديد ما إذا كانت العبارة صحيحة أم خاطئة', 'error');
      return;
    }

    try {
      const parsedKeywords = keywordsInput
        .split(/[،,|]+/)
        .map(s => s.trim())
        .filter(Boolean);
      const tfOptions = options.length >= 2 && options[0] === 'True' ? ['True', 'False'] : ['صح', 'خطأ'];
      const questionPayload: Partial<ExamQuestion> = {
        questionType,
        questionText: questionText.trim(),
        options:
          questionType === 'mcq'
            ? options.filter(o => o.trim().length > 0)
            : questionType === 'true_false'
            ? tfOptions
            : questionType === 'fill_blanks'
            ? options.map(o => o.trim()).filter(Boolean)
            : [],
        correctAnswer: correctAnswer.trim(),
        keywords: (questionType === 'short_answer' || questionType === 'fill_blanks') && parsedKeywords.length > 0 ? parsedKeywords : undefined,
        explanation: explanation.trim(),
        marks: Number(marks) || 10
      };

      if (editingQuestionId) {
        await api.updateExamQuestion(exam.id, editingQuestionId, questionPayload);
        setQuestions(prev => prev.map(q => q.id === editingQuestionId ? { ...q, ...questionPayload } : q));
        showToast('تم تعديل السؤال بنجاح ✅', 'success');
      } else {
        const res = await api.addExamQuestion(exam.id, questionPayload);
        const newQ: ExamQuestion = res.question || {
          id: 'q-' + Date.now(),
          examId: exam.id,
          ...questionPayload
        } as ExamQuestion;
        setQuestions(prev => [...prev, newQ]);
        showToast('تمت إضافة السؤال الجديد للاختبار ✅', 'success');
      }

      resetForm();
      onQuestionsUpdated();
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء حفظ السؤال', 'error');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا السؤال من الاختبار؟')) return;
    try {
      await api.deleteExamQuestion(exam.id, qId);
      setQuestions(prev => prev.filter(q => q.id !== qId));
      showToast('تم حذف السؤال من الاختبار', 'info');
      onQuestionsUpdated();
    } catch (e: any) {
      showToast('فشل حذف السؤال', 'error');
    }
  };

  const handleImportCurriculumQuestions = async () => {
    const pkg = ICT_CURRICULUM_DATA.find(p => p.id === selectedCurriculumId);
    if (!pkg) return;

    let sourceQuestions: Omit<ExamQuestion, 'examId'>[] = pkg.questions;
    let scopeLabel = `${pkg.grade} - ${pkg.subjectName}`;

    if (pkg.id === 'ict-sec2-baccalaureate-en') {
      if (selectedSec2Scope === 'quick-10') {
        sourceQuestions = buildSec2QuickReviewQuiz({ questionCount: 10, examId: exam.id });
        scopeLabel = 'مراجعة سريعة شاملة (10 أسئلة - جميع الأنواع)';
      } else if (selectedSec2Scope.startsWith('unit-')) {
        const uNum = Number(selectedSec2Scope.replace('unit-', '')) || 1;
        sourceQuestions = buildSec2QuickReviewQuiz({ unitNumber: uNum, questionCount: 10, examId: exam.id });
        scopeLabel = `الوحدة ${uNum} (10 أسئلة متنوعة)`;
      } else if (selectedSec2Scope !== 'all') {
        sourceQuestions = getSec2LessonQuestions(selectedSec2Scope, exam.id);
        const meta = SEC2_LESSONS_META.find(l => l.lessonId === selectedSec2Scope);
        scopeLabel = meta ? meta.titleEn : selectedSec2Scope;
      }
    }

    if (questions.length > 0 && !window.confirm(`هل ترغب في استيراد (${sourceQuestions.length} سؤالاً) من ${scopeLabel}؟ ستضاف الأسئلة للاختبار الحالي.`)) {
      return;
    }

    try {
      const newItems: ExamQuestion[] = sourceQuestions.map((q, idx) => ({
        ...q,
        id: `q-imp-${Date.now()}-${idx}`,
        examId: exam.id
      }));

      for (const item of newItems) {
        await api.addExamQuestion(exam.id, item).catch(() => {});
      }

      setQuestions(prev => [...prev, ...newItems]);
      showToast(`تم استيراد ${newItems.length} سؤالاً بنجاح من (${scopeLabel})! 📚✨`, 'success');
      onQuestionsUpdated();
    } catch (e) {
      showToast('خطأ أثناء استيراد الأسئلة', 'error');
    }
  };

  const handleSaveExamMeta = async () => {
    if (!examTitle.trim()) {
      showToast('عنوان الاختبار مطلوب', 'error');
      return;
    }
    setIsSavingMeta(true);
    try {
      await api.updateExam(exam.id, {
        title: examTitle.trim(),
        durationMinutes: Number(durationMinutes) || 30,
        totalMarks: Number(totalMarks) || 100,
        passingMarks: Number(passingMarks) || 60,
        instructions: instructions.trim()
      });
      showToast('تم تحديث إعدادات وبيانات الاختبار بنجاح ✅', 'success');
      setIsEditingExamMeta(false);
      onQuestionsUpdated();
    } catch (e: any) {
      showToast('فشل تحديث بيانات الاختبار', 'error');
    } finally {
      setIsSavingMeta(false);
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[135] bg-slate-950/75 backdrop-blur-md flex items-center justify-center overflow-hidden ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`bg-white dark:bg-slate-900 w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden transition-all duration-150 ${
          isFullscreen
            ? 'w-screen h-[100dvh] max-w-none rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-7xl h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        
        {/* Top Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-white/20 backdrop-blur-sm rounded-2xl text-white shrink-0">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-black">
                  معاينة وتعديل أسئلة الاختبار 📝
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-white/20 text-white">
                  {questions.length} أسئلة
                </span>
              </div>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5 truncate">
                {examTitle} • ({durationMinutes} دقيقة | الدرجة الكلية: {totalMarks})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {/* Student Preview Button */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchStudentPreview(exam);
              }}
              className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-md shadow-amber-400/30 transition-all cursor-pointer"
              title="تجربة الاختبار في وضع الطالب"
            >
              <Eye className="w-4 h-4" />
              <span>معاينة كطالب (تجريبي) 🎓</span>
            </button>

            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen(v => !v)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
              title={isFullscreen ? 'تصغير للوضع العادي' : 'تكبير لملء الشاشة بالكامل'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span>{isFullscreen ? 'حجم عادي' : 'ملء الشاشة'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/80 hover:text-white hover:bg-white/15 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Subheader / Exam Meta & Curriculum Importer Bar */}
        <div className="shrink-0 bg-slate-50 dark:bg-slate-800/80 p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsEditingExamMeta(!isEditingExamMeta)}
              className="px-3 py-1.5 bg-white dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-600 flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-600" />
              <span>{isEditingExamMeta ? 'إغلاق تعديل الإعدادات' : 'تعديل زمن ودرجات الاختبار ⚙️'}</span>
              {isEditingExamMeta ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={() => {
                resetForm();
                setIsAddingNew(true);
                requestAnimationFrame(() => {
                  scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                });
              }}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة سؤال جديد ✍️</span>
            </button>
          </div>

          {/* Ministry Curriculum Quick Import & Language/Source Selectors */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-black text-slate-700 dark:text-slate-300">لغة الأسئلة:</span>
              <select
                value={questionLang}
                onChange={e => setQuestionLang(e.target.value as any)}
                className="bg-transparent text-xs font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none cursor-pointer"
              >
                <option value="ar">عربي 🇪🇬</option>
                <option value="en">English 🇬🇧</option>
                <option value="bilingual">مزدوج (Bilingual)</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-black text-slate-700 dark:text-slate-300">المصدر:</span>
              <select
                value={questionSource}
                onChange={e => setQuestionSource(e.target.value as any)}
                className="bg-transparent text-xs font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none cursor-pointer"
              >
                <option value="curriculum">بنك المنهج الرسمي</option>
                <option value="ministry">امتحانات الوزارة</option>
                <option value="ai">توليد ذكي (AI)</option>
                <option value="manual">إدخال يدوي</option>
              </select>
            </div>

            <select
              value={selectedCurriculumId}
              onChange={e => setSelectedCurriculumId(e.target.value)}
              className="px-3 py-1.5 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-semibold focus:outline-none"
            >
              {ICT_CURRICULUM_DATA.map(pkg => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.grade} ({pkg.questions.length} سؤال)
                </option>
              ))}
            </select>
            {selectedCurriculumId === 'ict-sec2-baccalaureate-en' && (
              <select
                value={selectedSec2Scope}
                onChange={e => setSelectedSec2Scope(e.target.value)}
                className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200 rounded-xl text-xs font-bold focus:outline-none max-w-[180px]"
              >
                <option value="quick-10">مراجعة سريعة (10 أسئلة)</option>
                <option value="unit-1">الوحدة 1</option>
                <option value="unit-2">الوحدة 2</option>
                <option value="unit-3">الوحدة 3</option>
                <option value="unit-4">الوحدة 4</option>
                <option value="all">كل وحدات المنهج</option>
              </select>
            )}
            <button
              onClick={handleImportCurriculumQuestions}
              className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white rounded-xl text-xs font-black shadow-sm transition-all cursor-pointer shrink-0 flex items-center gap-1"
              title="استيراد الأسئلة للاختبار الحالي"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>استيراد 📥</span>
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body: Exam Settings + Question Editor Form + Questions List */}
        <div
          ref={scrollBodyRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar"
        >
        {/* Collapsible Exam Settings Panel */}
        {isEditingExamMeta && (
          <div className="p-4 sm:p-5 bg-blue-50/50 dark:bg-slate-800/90 border-b border-blue-100 dark:border-slate-700 space-y-4 animate-in slide-in-from-top duration-150">
            <h4 className="text-xs font-black text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
              <span>تعديل إعدادات وسياسات الاختبار</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">عنوان الاختبار:</label>
                <input
                  type="text"
                  value={examTitle}
                  onChange={e => setExamTitle(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الزمن (بالدقائق):</label>
                <input
                  type="number"
                  value={durationMinutes}
                  onChange={e => setDurationMinutes(Number(e.target.value))}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الدرجة الكلية:</label>
                <input
                  type="number"
                  value={totalMarks}
                  onChange={e => setTotalMarks(Number(e.target.value))}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">درجة النجاح:</label>
                <input
                  type="number"
                  value={passingMarks}
                  onChange={e => setPassingMarks(Number(e.target.value))}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 text-xs">تعليمات الاختبار للطالب:</label>
              <textarea
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                rows={2}
                placeholder="أدخل تعليمات وإرشادات الاختبار التي تظهر للطالب..."
                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setIsEditingExamMeta(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveExamMeta}
                disabled={isSavingMeta}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingMeta ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Question Add / Edit Form Panel */}
        {(isAddingNew || editingQuestionId) && (
          <div className="p-4 sm:p-5 bg-indigo-50/70 dark:bg-slate-800/95 border-b border-indigo-100 dark:border-slate-700 space-y-4 animate-in slide-in-from-top duration-150">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-indigo-900 dark:text-indigo-300 flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-indigo-600" />
                <span>{editingQuestionId ? 'تعديل السؤال المحدد' : 'إضافة سؤال جديد إلى الاختبار'}</span>
              </h4>
              <button
                onClick={resetForm}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>إلغاء</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">نص السؤال *</label>
                <textarea
                  value={questionText}
                  onChange={e => setQuestionText(e.target.value)}
                  rows={2}
                  placeholder="مثال: أي من أجهزة الشبكة التالية يقوم بإرسال البيانات لجهاز محدد؟"
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div className="space-y-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">نوع السؤال</label>
                  <select
                    value={questionType}
                    onChange={e => {
                      const newType = e.target.value as any;
                      setQuestionType(newType);
                      if (newType === 'true_false') {
                        const isEn = /[a-zA-Z]{4,}/.test(questionText || examTitle);
                        const tfOpts = isEn ? ['True', 'False'] : ['صح', 'خطأ'];
                        setOptions(tfOpts);
                        setCorrectAnswer(tfOpts[0]);
                      } else if (newType === 'mcq') {
                        setOptions(['', '', '', '']);
                        setCorrectAnswer('');
                      } else {
                        setOptions([]);
                        setCorrectAnswer('');
                      }
                    }}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold"
                  >
                    <option value="mcq">اختيار من متعدد (Choose / MCQ)</option>
                    <option value="true_false">صواب أو خطأ (True / False)</option>
                    <option value="fill_blanks">أكمل الفراغات (Complete)</option>
                    <option value="short_answer">سؤال مقالي / أجب (Answer)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">درجة السؤال</label>
                  <input
                    type="number"
                    value={marks}
                    onChange={e => setMarks(Number(e.target.value))}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Options Input for MCQ */}
            {questionType === 'mcq' && (
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  خيارات الإجابة (اختر الدائرة بجانب الإجابة الصحيحة):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                      <input
                        type="radio"
                        name="correctAnswerSelect"
                        checked={correctAnswer === opt && opt.trim().length > 0}
                        onChange={() => setCorrectAnswer(opt)}
                        className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        title="تحديد هذه الإجابة كإجابة نموذجية صحيحة"
                      />
                      <input
                        type="text"
                        placeholder={`الخيار ${idx + 1}`}
                        value={opt}
                        onChange={e => {
                          const newOpts = [...options];
                          const oldVal = newOpts[idx];
                          newOpts[idx] = e.target.value;
                          setOptions(newOpts);
                          if (correctAnswer === oldVal) {
                            setCorrectAnswer(e.target.value);
                          }
                        }}
                        className="flex-1 text-xs bg-transparent border-0 focus:outline-none font-medium"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* True/False Selection */}
            {questionType === 'true_false' && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    الإجابة الصحيحة للعبارة:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const isCurrentlyEn = options[0] === 'True';
                      const nextOpts = isCurrentlyEn ? ['صح', 'خطأ'] : ['True', 'False'];
                      setOptions(nextOpts);
                      setCorrectAnswer(nextOpts[0]);
                    }}
                    className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {options[0] === 'True' ? 'تبديل إلى عربي (صح / خطأ)' : 'Switch to English (True / False)'}
                  </button>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer text-xs font-bold">
                    <input
                      type="radio"
                      name="tf_answer"
                      value={options[0] || 'صح'}
                      checked={correctAnswer === (options[0] || 'صح')}
                      onChange={() => setCorrectAnswer(options[0] || 'صح')}
                      className="text-emerald-600"
                    />
                    <span>{options[0] || 'صح'}</span>
                  </label>
                  <label className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer text-xs font-bold">
                    <input
                      type="radio"
                      name="tf_answer"
                      value={options[1] || 'خطأ'}
                      checked={correctAnswer === (options[1] || 'خطأ')}
                      onChange={() => setCorrectAnswer(options[1] || 'خطأ')}
                      className="text-red-600"
                    />
                    <span>{options[1] || 'خطأ'}</span>
                  </label>
                </div>
              </div>
            )}

            {/* Short Answer / Fill Blanks Exact Target + Answer Keys */}
            {(questionType === 'short_answer' || questionType === 'fill_blanks') && (
              <div className="space-y-2.5 pt-1">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {questionType === 'fill_blanks' ? 'الكلمة الناقصة / الإجابة النموذجية (افصل البدائل بـ |):' : 'الإجابة النموذجية المختصرة:'}
                  </label>
                  <input
                    type="text"
                    placeholder={questionType === 'fill_blanks' ? 'مثال: Cloud | Cloud computing' : 'مثال: Frontend shows UI, Backend handles server logic, Database stores data'}
                    value={correctAnswer}
                    onChange={e => setCorrectAnswer(e.target.value)}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                </div>
                {questionType === 'fill_blanks' && (
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-amber-700 dark:text-amber-300">
                      🧩 كلمات بنك الكلمات للسؤال (للسحب والإفلات — افصل بفاصلة ,):
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: Wi-Fi, ports, Router, Smart gloves"
                      value={options.filter(Boolean).join(', ')}
                      onChange={e =>
                        setOptions(
                          e.target.value
                            .split(/[،,]+/)
                            .map(s => s.trim())
                            .filter(Boolean)
                        )
                      }
                      className="w-full p-2.5 bg-amber-50/40 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-700/60 rounded-xl text-xs font-bold"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    🔑 الكلمات المفتاحية للتصحيح التلقائي (Answer Keys — افصل بفاصلة ، أو , وبدائل الكلمة بـ /):
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="e.g. frontend/ui, backend/server, database/store"
                    value={keywordsInput}
                    onChange={e => setKeywordsInput(e.target.value)}
                    className="w-full p-2.5 bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-300 dark:border-emerald-700/60 rounded-xl text-xs font-mono"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    يأخذ الطالب الدرجة عند كتابة هذه الكلمات المفتاحية بدون محاسبته على أخطاء الصياغة الإنجليزية أو الجرامر.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                شرح توضيحي للإجابة (يظهر للطالب بعد التسليم):
              </label>
              <input
                type="text"
                placeholder="مثال: المحول جهاز شبكي يرسل البيانات فقط إلى الجهاز المعني."
                value={explanation}
                onChange={e => setExplanation(e.target.value)}
                className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={resetForm}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveQuestion}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>حفظ السؤال في الاختبار ✅</span>
              </button>
            </div>
          </div>
        )}

        {/* Questions List Body */}
        <div className="p-4 sm:p-6 space-y-4">
          {isLoading ? (
            <div className="text-center py-12 space-y-3">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
              <p className="text-xs text-slate-500 font-bold">جاري تحميل أسئلة الاختبار...</p>
            </div>
          ) : questions.length === 0 ? (
            <div className="text-center py-12 space-y-4 bg-slate-50 dark:bg-slate-800/40 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8">
              <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">لا توجد أسئلة في هذا الاختبار بعد!</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  يمكنك إضافة أسئلة يدوياً أو استيراد حزمة أسئلة منهج تكنولوجيا المعلومات والاتصالات المعتمدة بضغطة زر واحدة.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setIsAddingNew(true)}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة أول سؤال</span>
                </button>
                <button
                  onClick={handleImportCurriculumQuestions}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>استيراد أسئلة الصف السادس ICT</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                    editingQuestionId === q.id
                      ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20 ring-2 ring-indigo-500/20 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const { sourceLabel } = extractQuestionSourceMeta(q);
                          return (
                            <span
                              title={sourceLabel ? `المصدر: ${sourceLabel}` : `السؤال رقم ${idx + 1}`}
                              className="group/qsrc relative w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center text-xs font-black cursor-help"
                            >
                              {idx + 1}
                              {sourceLabel && (
                                <span className="pointer-events-none opacity-0 group-hover/qsrc:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-amber-200 text-[11px] font-bold shadow-lg border border-amber-400/40">
                                  📚 المصدر: {sourceLabel}
                                </span>
                              )}
                            </span>
                          );
                        })()}

                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-750 text-slate-700 dark:text-slate-300">
                          {q.questionType === 'mcq' && 'اختيار من متعدد 🔘'}
                          {q.questionType === 'true_false' && 'صواب أو خطأ ⚖️'}
                          {q.questionType === 'fill_blanks' && 'أكمل الفراغات ✍️'}
                          {q.questionType === 'short_answer' && 'سؤال مقالي / قصير 📝'}
                          {q.questionType === 'coding' && 'تحدي عملي 💻'}
                        </span>

                        <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                          {q.marks || 10} درجات
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white pt-1">
                        {extractQuestionSourceMeta(q).cleanQuestionText}
                      </h4>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleStartEdit(q)}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-750 rounded-xl transition-colors cursor-pointer"
                        title="تعديل هذا السؤال"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-750 rounded-xl transition-colors cursor-pointer"
                        title="حذف هذا السؤال"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Options List */}
                  {q.questionType === 'mcq' && q.options && q.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-750">
                      {q.options.map((opt, oIdx) => {
                        const isCorrect = opt === q.correctAnswer;
                        return (
                          <div
                            key={oIdx}
                            className={`p-2.5 rounded-xl text-xs flex items-center justify-between border ${
                              isCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold'
                                : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span>{opt}</span>
                            {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* True/False or Short Answer Display */}
                  {q.questionType !== 'mcq' && q.correctAnswer && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-750 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-slate-500 font-medium">الإجابة النموذجية:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                          {q.correctAnswer}
                        </span>
                      </div>
                      {Array.isArray(q.keywords) && q.keywords.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
                          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">Answer Keys:</span>
                          {q.keywords.map((kw, kIdx) => (
                            <span key={kIdx} className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700/60 text-indigo-800 dark:text-indigo-200 font-mono text-[10px] font-bold">
                              {kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Explanation preview */}
                  {q.explanation && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-2">
                      💡 التوضيح: {q.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 p-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            إجمالي درجات الأسئلة: <span className="font-bold text-slate-800 dark:text-white">{questions.reduce((sum, q) => sum + (q.marks || 10), 0)} درجة</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onLaunchStudentPreview(exam);
              }}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>معاينة كطالب الآن 👁️</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
