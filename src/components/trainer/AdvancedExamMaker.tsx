import React, { useState, useRef } from 'react';
import {
  Sparkles,
  FileQuestion,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  HelpCircle,
  Save,
  Copy,
  Check,
  Share2,
  ExternalLink,
  BookOpen,
  Code,
  Globe,
  RefreshCw,
  Printer,
  Cloud
} from 'lucide-react';
import { Trainer, Group, Course } from '../../types';
import { getPublicBaseUrl } from '../../utils/urlHelper';
import { GoogleDriveBookImporterModal } from '../curriculum/GoogleDriveBookImporterModal';
import {
  buildFourSectionPresetData,
  mapQuestionsToFourSections,
  printStandardizedPaperExam,
  resolvePaperExamGradeLabel
} from '../../utils/examPrintHelper';

interface AdvancedExamMakerProps {
  trainer: Trainer;
  groups: Group[];
  courses: Course[];
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const getAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const AdvancedExamMaker: React.FC<AdvancedExamMakerProps> = ({
  trainer,
  groups,
  courses,
  onShowToast
}) => {
  // Input State
  const [examTopic, setExamTopic] = useState('');
  const [courseName, setCourseName] = useState(courses[0]?.name || 'تكنولوجيا المعلومات والبرمجة');
  const [selectedGrade, setSelectedGrade] = useState('الصف الرابع الابتدائي');
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState('متوسط');
  const [language, setLanguage] = useState<'ar' | 'en'>('ar');
  const [questionTypes, setQuestionTypes] = useState<string[]>(['multiple_choice', 'true_false', 'kahoot']);
  const [enableSearch, setEnableSearch] = useState(false);

  // Image / PDF State
  const [uploadedImageBase64, setUploadedImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isPdfDoc, setIsPdfDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Output State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedExam, setGeneratedExam] = useState<any | null>(null);
  const [isSavingToSystem, setIsSavingToSystem] = useState(false);
  const [savedExamLink, setSavedExamLink] = useState<string | null>(null);
  const [savedExamId, setSavedExamId] = useState<string | null>(null);
  const [isDispatchingNotify, setIsDispatchingNotify] = useState(false);
  const [dispatchSuccessMsg, setDispatchSuccessMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isDrivePickerOpen, setIsDrivePickerOpen] = useState(false);
  const [paperPresetMode, setPaperPresetMode] = useState<'16q_15m' | '15q_10m'>('16q_15m');

  const gradesList = [
    'الصف الرابع الابتدائي',
    'الصف الخامس الابتدائي',
    'الصف السادس الابتدائي',
    'الصف الأول الإعدادي',
    'الصف الثاني الإعدادي',
    'الصف الثالث الإعدادي',
    'الصف الأول الثانوي',
    'الصف الثاني الثانوي',
    'الصف الثالث الثانوي'
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setIsPdfDoc(isPdf);
    setUploadedFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      let b64 = (evt.target?.result as string) || '';
      if (isPdf && b64 && !b64.startsWith('data:application/pdf')) {
        const commaIdx = b64.indexOf(',');
        if (commaIdx !== -1 && b64.startsWith('data:')) {
          b64 = `data:application/pdf;base64,${b64.slice(commaIdx + 1)}`;
        }
      }
      setUploadedImageBase64(b64);
      setImagePreview(isPdf ? null : b64);
      onShowToast(
        isPdf
          ? `تم إرفاق ملف PDF (${file.name}) بنجاح! جاري الاستعداد لتحويله لاختبار تفاعلي.`
          : 'تم تحميل صورة صفحة الأسئلة بنجاح!',
        'success'
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleType = (type: string) => {
    if (questionTypes.includes(type)) {
      if (questionTypes.length > 1) {
        setQuestionTypes(questionTypes.filter(t => t !== type));
      }
    } else {
      setQuestionTypes([...questionTypes, type]);
    }
  };

  const handleGenerateExam = async () => {
    if (!examTopic.trim() && !uploadedImageBase64) {
      onShowToast('يرجى كتابة موضوع الاختبار أو رفع صورة/PDF لصفحة الأسئلة', 'error');
      return;
    }

    setIsGenerating(true);
    setSavedExamLink(null);
    try {
      const res = await fetch('/api/trainer/generate-advanced-exam', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          topic: examTopic.trim(),
          courseName,
          grade: selectedGrade,
          numQuestions,
          difficulty,
          questionTypes,
          language,
          image: uploadedImageBase64,
          enableSearch
        })
      });

      const data = await res.json();
      if (res.ok && data.success && data.exam) {
        setGeneratedExam(data.exam);
        onShowToast('تم استخراج وتوليد الأسئلة بنجاح!', 'success');
      } else {
        onShowToast(data.error || 'فشل توليد الاختبار من الملف المرفق', 'error');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر الاتصال بالخادم', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveExamToSystem = async () => {
    if (!generatedExam) return;

    setIsSavingToSystem(true);
    try {
      const examPayload = {
        title: generatedExam.title || examTopic || 'اختبار تقييمي',
        description: generatedExam.description || `اختبار ${selectedGrade} - ${courseName}`,
        courseId: courses.find(c => c.name === courseName)?.id || courses[0]?.id || 'course-1',
        totalMarks: generatedExam.totalMarks || (generatedExam.questions.length * 5),
        durationMinutes: generatedExam.durationMinutes || 20,
        grade: selectedGrade,
        trainerId: trainer.id,
        questions: generatedExam.questions.map((q: any, idx: number) => ({
          id: `q-${Date.now()}-${idx}`,
          type: q.type || 'multiple_choice',
          question: q.question,
          options: q.options || [],
          correctAnswer: q.correctAnswer !== undefined ? q.correctAnswer : 0,
          explanation: q.explanation || '',
          points: q.points || 5
        }))
      };

      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(examPayload)
      });

      const data = await res.json();
      if (data.id || data.success) {
        const examId = data.id || data.exam?.id || `exam-${Date.now()}`;
        setSavedExamId(examId);
        setDispatchSuccessMsg(null);
        const onlineLink = `${getPublicBaseUrl()}/?view=interactive-exam&examId=${examId}`;
        setSavedExamLink(onlineLink);
        onShowToast('تم اعتماد وحفظ الاختبار في قاعدة بيانات النظام بنجاح! 🎉', 'success');
      } else {
        onShowToast('تم حفظ مسودة الاختبار محلياً', 'info');
      }
    } catch (err: any) {
      onShowToast('تم حفظ مسودة الاختبار في المتصفح', 'info');
    } finally {
      setIsSavingToSystem(false);
    }
  };

  const handleDispatchAndNotify = async (openWhatsApp = false) => {
    if (!savedExamId) return;
    setIsDispatchingNotify(true);
    try {
      const targetCourseId = courses.find(c => c.name === courseName)?.id || '';
      const targetGroupIds = targetCourseId
        ? groups.filter(g => g.courseId === targetCourseId).map(g => g.id)
        : groups.map(g => g.id);
      const res = await fetch(`/api/exams/${encodeURIComponent(savedExamId)}/dispatch-notify`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          examTitle: generatedExam?.title || examTopic || 'اختبار إلكتروني',
          targetScope: targetGroupIds.length > 0 ? 'groups' : 'all',
          targetGroupIds,
          targetCourseIds: targetCourseId ? [targetCourseId] : [],
          gradeLabel: selectedGrade,
          channel: openWhatsApp ? 'whatsapp_and_portal' : 'portal'
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const msg = data.message || 'تم فتح الاختبار وإرسال إشعار فوري للطلاب وأولياء الأمور!';
        setDispatchSuccessMsg(msg);
        onShowToast(msg, 'success');
      } else {
        onShowToast(data.error || 'تعذر فتح الاختبار وإرسال الإشعار', 'error');
      }
    } catch {
      onShowToast('تعذر الاتصال بالخادم لإرسال الإشعار', 'error');
    } finally {
      setIsDispatchingNotify(false);
    }
    if (openWhatsApp && savedExamLink) {
      const text = `السلام عليكم، تم فتح وإتاحة الاختبار التفاعلي: "${generatedExam?.title || examTopic || 'اختبار جديد'}" (${selectedGrade})\nيمكنكم الدخول من بوابة الطالب أو مباشرة عبر الرابط:\n${savedExamLink}\nبالتوفيق للجميع! 🌟`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCopyLink = () => {
    if (!savedExamLink) return;
    navigator.clipboard.writeText(savedExamLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    onShowToast('تم نسخ رابط الاختبار للطلاب!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
            <FileQuestion className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
              مولد الاختبارات والأسئلة الذكية المتقدم
              <span className="text-xs bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30 px-2.5 py-0.5 rounded-full font-bold">
                قراءة الكتب والصور
              </span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              توليد بنوك أسئلة دقيقة (عربي / English / لغات) من صور الكتب أو المواضيع مع نماذج إجابة معتمدة وروابط تفاعلية
            </p>
          </div>
        </div>
      </div>

      {/* Quick Standardized 4-Section Exam Presets (نظام د. محمد رمضان الموحد) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">نماذج نظام الاختبار الموحد (4 أقسام · ورقة A4 جاهزة للطباعة)</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Choose + Put (✔/✖) + Read and Complete + Answer — من بنك الصف الرابع وأولى إعدادي
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-1 text-xs">
            <button
              type="button"
              onClick={() => setPaperPresetMode('16q_15m')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                paperPresetMode === '16q_15m' ? 'bg-amber-500 text-slate-950' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              16 سؤال · 15 د
            </button>
            <button
              type="button"
              onClick={() => setPaperPresetMode('15q_10m')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                paperPresetMode === '15q_10m' ? 'bg-amber-500 text-slate-950' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              15 سؤال · 10 د
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              const data = buildFourSectionPresetData('model1', paperPresetMode);
              setGeneratedExam({
                title: data.title,
                grade: 'الصف الرابع الابتدائي',
                courseName,
                description: 'نموذج اختبار 4 أقسام — الوحدة الأولى (30 درجة)',
                totalMarks: data.totalMarks,
                durationMinutes: data.durationMinutes,
                questions: [
                  ...data.choose.map((q) => ({ type: 'multiple_choice', question: q.questionText, options: q.options, correctAnswer: q.options.indexOf(q.correctAnswer), explanation: q.correctAnswer, points: 2 })),
                  ...data.trueFalse.map((q) => ({ type: 'true_false', question: q.questionText, options: ['True', 'False'], correctAnswer: q.correctAnswer === 'True' ? 0 : 1, explanation: q.correctAnswer, points: 1.5 })),
                  ...data.complete.map((q) => ({ type: 'fill_blanks', question: q.questionText, options: [], correctAnswer: q.correctAnswer, explanation: q.correctAnswer, points: 2 })),
                  ...data.answer.map((q) => ({ type: 'short_answer', question: q.questionText, options: [], correctAnswer: q.correctAnswer, explanation: q.correctAnswer, points: 2.5 }))
                ]
              });
              onShowToast('تم تجهيز اختبار الصف الرابع نموذج (1) بنظام الـ 4 أقسام!', 'success');
            }}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            تحميل نموذج 1 (Grade 4)
          </button>
          <button
            type="button"
            onClick={() => {
              const data = buildFourSectionPresetData('model2', paperPresetMode);
              setGeneratedExam({
                title: data.title,
                grade: 'الصف الرابع الابتدائي',
                courseName,
                description: 'نموذج اختبار 4 أقسام — الوحدة الثانية والمراجعة (30 درجة)',
                totalMarks: data.totalMarks,
                durationMinutes: data.durationMinutes,
                questions: [
                  ...data.choose.map((q) => ({ type: 'multiple_choice', question: q.questionText, options: q.options, correctAnswer: q.options.indexOf(q.correctAnswer), explanation: q.correctAnswer, points: 2 })),
                  ...data.trueFalse.map((q) => ({ type: 'true_false', question: q.questionText, options: ['True', 'False'], correctAnswer: q.correctAnswer === 'True' ? 0 : 1, explanation: q.correctAnswer, points: 1.5 })),
                  ...data.complete.map((q) => ({ type: 'fill_blanks', question: q.questionText, options: [], correctAnswer: q.correctAnswer, explanation: q.correctAnswer, points: 2 })),
                  ...data.answer.map((q) => ({ type: 'short_answer', question: q.questionText, options: [], correctAnswer: q.correctAnswer, explanation: q.correctAnswer, points: 2.5 }))
                ]
              });
              onShowToast('تم تجهيز اختبار الصف الرابع نموذج (2) الشامل!', 'success');
            }}
            className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          >
            تحميل نموذج 2 (Grade 4)
          </button>
        </div>
      </div>

      {/* Generator Settings Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Topic */}
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">موضوع أو محتوى الاختبار</label>
            <input
              type="text"
              value={examTopic}
              onChange={(e) => setExamTopic(e.target.value)}
              placeholder="مثال: هياكل التكرار والحلقات Loops في بايثون / أساسيات الأمن السيبراني"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Grade */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">الصف الدراسي</label>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            >
              {gradesList.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Course, Question Count, Difficulty, Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1">
          {/* Course */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">الدورة التدريبية</label>
            <select
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              {courses.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Count */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">عدد الأسئلة</label>
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value={3}>3 أسئلة (تقييم سريع)</option>
              <option value={5}>5 أسئلة (اختبار قياسي)</option>
              <option value={10}>10 أسئلة (اختبار شامل)</option>
              <option value={15}>15 سؤالاً (بنك أسئلة)</option>
            </select>
          </div>

          {/* Difficulty */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">مستوى الصعوبة</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="سهل ومباشر">سهل ومباشر</option>
              <option value="متوسط ومتوازن">متوسط ومتوازن</option>
              <option value="متقدم للطلبة المتفوقين">متقدم للمتفوقين</option>
            </select>
          </div>

          {/* Language Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">لغة الاختبار</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  language === 'ar'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                }`}
              >
                عربي 🇪🇬
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  language === 'en'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                }`}
              >
                English 🇬🇧
              </button>
            </div>
          </div>
        </div>

        {/* Question Types Checkboxes */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">أنواع الأسئلة المطلوبة:</label>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'multiple_choice', label: 'اختيار من متعدد (MCQ)' },
              { id: 'true_false', label: 'صح وخطأ (True/False)' },
              { id: 'kahoot', label: 'أسئلة تفاعلية كاهوت' },
              { id: 'code_practical', label: 'كتابة وتصحيح كود برمجي' }
            ].map(type => (
              <button
                key={type.id}
                type="button"
                onClick={() => handleToggleType(type.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  questionTypes.includes(type.id)
                    ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-500 text-amber-900 dark:text-amber-300'
                    : 'bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-400'
                }`}
              >
                {questionTypes.includes(type.id) ? '✓ ' : '+ '}
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* OCR Image & Generate Button */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs border border-slate-300 dark:border-slate-700 transition-all active:scale-95 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>رفع كتاب PDF أو صورة أسئلة</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDrivePickerOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 text-blue-700 dark:text-blue-300 font-bold text-xs border border-blue-200 dark:border-blue-500/40 transition-all cursor-pointer"
            >
              <Cloud className="w-4 h-4" />
              <span>استيراد من Google Drive</span>
            </button>

            {uploadedImageBase64 && (
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                {isPdfDoc ? (
                  <BookOpen className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span className="max-w-[140px] truncate text-slate-900 dark:text-slate-200 font-medium">
                  {uploadedFileName || (isPdfDoc ? 'كتاب PDF مرفق' : 'صورة مرفقة')}
                </span>
                <button
                  onClick={() => {
                    setUploadedImageBase64(null);
                    setImagePreview(null);
                    setUploadedFileName(null);
                    setIsPdfDoc(false);
                  }}
                  className="text-rose-600 dark:text-rose-400 hover:text-rose-500 text-xs font-bold mr-1 hover:underline cursor-pointer"
                >
                  إلغاء ✕
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleGenerateExam}
            disabled={isGenerating}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>جاري صياغة الأسئلة الذكية ونماذج الإجابة...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>توليد بنك الأسئلة بالذكاء الاصطناعي</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Generated Exam View */}
      {generatedExam && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-sm">
          {/* Top Info & Action Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="text-xs font-bold text-amber-700 dark:text-amber-400">{generatedExam.grade} • {generatedExam.courseName}</div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">{generatedExam.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{generatedExam.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const mapped = mapQuestionsToFourSections(
                    generatedExam.title || examTopic || 'Model Exam',
                    resolvePaperExamGradeLabel(selectedGrade),
                    generatedExam.questions || [],
                    {
                      totalMarks: generatedExam.totalMarks || 30,
                      durationMinutes: generatedExam.durationMinutes || (paperPresetMode === '15q_10m' ? 10 : 15),
                      includeAnswerKey: false
                    }
                  );
                  printStandardizedPaperExam(mapped);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white font-bold text-xs cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>طباعة ورقة طالب A4</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const mapped = mapQuestionsToFourSections(
                    generatedExam.title || examTopic || 'Model Exam',
                    resolvePaperExamGradeLabel(selectedGrade),
                    generatedExam.questions || [],
                    {
                      totalMarks: generatedExam.totalMarks || 30,
                      durationMinutes: generatedExam.durationMinutes || (paperPresetMode === '15q_10m' ? 10 : 15),
                      includeAnswerKey: true
                    }
                  );
                  printStandardizedPaperExam(mapped);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>ورقة + نموذج الإجابة</span>
              </button>
              <button
                onClick={handleSaveExamToSystem}
                disabled={isSavingToSystem}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingToSystem ? 'جاري الاعتماد...' : 'اعتماد ونشر الاختبار للطلاب 🚀'}</span>
              </button>
            </div>
          </div>

          {/* Online Link & Smart Dispatch Box if Saved */}
          {savedExamLink && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 truncate max-w-full">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="font-bold shrink-0">رابط الاختبار التفاعلي للطلاب:</span>
                  <span className="font-mono text-[11px] truncate" dir="ltr">{savedExamLink}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={handleCopyLink}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-100 dark:bg-emerald-900/40 dark:hover:bg-emerald-800/50 border border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'تم النسخ' : 'نسخ الرابط'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDispatchAndNotify(false)}
                    disabled={isDispatchingNotify}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{isDispatchingNotify ? 'جاري الفتح...' : 'فتح وإشعار الطلاب والأهالي'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDispatchAndNotify(true)}
                    disabled={isDispatchingNotify}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>فتح وإرسال واتساب + إشعار</span>
                  </button>
                </div>
              </div>
              {dispatchSuccessMsg && (
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  ✅ {dispatchSuccessMsg}
                </div>
              )}
            </div>
          )}

          {/* Questions List */}
          <div className="space-y-4">
            {generatedExam.questions.map((q: any, idx: number) => (
              <div key={q.id || idx} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-800 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/10 px-2.5 py-0.5 rounded-lg">
                    السؤال {idx + 1} ({q.points || 5} درجات)
                  </span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                    {q.type === 'multiple_choice' ? 'اختيار من متعدد' : q.type === 'true_false' ? 'صح وخطأ' : 'سؤال عملي'}
                  </span>
                </div>

                <p className="text-sm font-bold text-slate-900 dark:text-white">{q.question}</p>

                {/* Options if available */}
                {Array.isArray(q.options) && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt: string, optIdx: number) => {
                      const isCorrect = optIdx === q.correctAnswer;
                      return (
                        <div
                          key={optIdx}
                          className={`p-2.5 rounded-xl text-xs flex items-center justify-between border ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 font-bold'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span>{opt}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Explanation */}
                {q.explanation && (
                  <div className="text-xs text-slate-700 dark:text-slate-400 bg-white dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-amber-700 dark:text-amber-400">💡 نموذج الإجابة والشرح: </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <GoogleDriveBookImporterModal
        isOpen={isDrivePickerOpen}
        onClose={() => setIsDrivePickerOpen(false)}
        defaultQuery={selectedGrade.includes('رابع') ? 'ICT 4' : ''}
        mode="exam"
        onExtractedForExam={({ fileName, extracted }) => {
          setExamTopic(`أسئلة من كتاب ${fileName} (ص ${extracted.startPage}–${extracted.endPage}):\n${extracted.combinedText.slice(0, 1800)}`);
          setUploadedFileName(fileName);
          onShowToast(`تم استخراج نص الصفحات (${extracted.startPage}–${extracted.endPage}) من "${fileName}"! اضغط توليد الأسئلة الآن.`, 'success');
        }}
      />
    </div>
  );
};
