import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Search,
  Database,
  BookOpen,
  CheckCircle2,
  Shuffle,
  Sparkles,
  Radio,
  Check,
  Filter,
  Trash2,
  Loader2,
  Layers,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { api } from '../services/api';
import { Course, Group, Exam } from '../types';
import { ICT_CURRICULUM_DATA } from '../data/ictCurriculumQuestions';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';

interface QuestionBankExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  groups: Group[];
  initialCourseId?: string;
  initialGroupId?: string;
  onExamCreated?: (newExam: Exam) => void;
  onBroadcastToLab?: (exam: Exam) => void;
  onOpenBookUpload?: () => void;
}

interface UnifiedBankQuestion {
  uid: string;
  source: 'bank' | 'curriculum';
  sourceLabel: string;
  subject: string;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  marks: number;
}

export const QuestionBankExamModal: React.FC<QuestionBankExamModalProps> = ({
  isOpen,
  onClose,
  courses,
  groups,
  initialCourseId,
  initialGroupId,
  onExamCreated,
  onBroadcastToLab,
  onOpenBookUpload
}) => {
  const [sourceTab, setSourceTab] = useState<'bank' | 'curriculum'>('bank');
  const [bankItems, setBankItems] = useState<UnifiedBankQuestion[]>([]);
  const [isLoadingBank, setIsLoadingBank] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer'>('all');
  const [selectedCurriculumPkgId, setSelectedCurriculumPkgId] = useState<string>(ICT_CURRICULUM_DATA[0]?.id || '');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [examTitle, setExamTitle] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId || courses[0]?.id || '');
  const [selectedGroupId, setSelectedGroupId] = useState(initialGroupId || '');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);

  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSelectedIds([]);
    if (initialGroupId) {
      setSelectedGroupId(initialGroupId);
      const grp = groups.find((g) => g.id === initialGroupId);
      if (grp?.courseId) setSelectedCourseId(grp.courseId);
    } else if (initialCourseId) {
      setSelectedCourseId(initialCourseId);
    } else if (courses[0]?.id && !selectedCourseId) {
      setSelectedCourseId(courses[0].id);
    }

    let active = true;
    setIsLoadingBank(true);
    api
      .getQuestionBank()
      .then((rawList) => {
        if (!active) return;
        const normalized: UnifiedBankQuestion[] = (Array.isArray(rawList) ? rawList : [])
          .filter((item: any) => item && (item.questionText || item.question))
          .map((item: any, idx: number) => {
            const rawType = String(item.questionType || item.type || 'mcq').toLowerCase();
            const qType: UnifiedBankQuestion['questionType'] =
              rawType === 'true_false'
                ? 'true_false'
                : rawType === 'fill_blanks'
                  ? 'fill_blanks'
                  : rawType === 'short_answer'
                    ? 'short_answer'
                    : 'mcq';
            const opts = Array.isArray(item.options)
              ? item.options.map((o: any) => String(o)).filter(Boolean)
              : qType === 'true_false'
                ? ['صح', 'خطأ']
                : [];
            return {
              uid: `bank:${item.id || idx}`,
              source: 'bank',
              sourceLabel: item.courseName || item.subject || item.gradeLevel || 'بنك الأسئلة',
              subject: String(item.subject || item.courseName || item.gradeLevel || 'عام'),
              questionType: qType,
              questionText: String(item.questionText || item.question || '').trim(),
              options: opts,
              correctAnswer: String(item.correctAnswer ?? opts[0] ?? ''),
              explanation: item.explanation ? String(item.explanation) : '',
              marks: Number(item.marks) > 0 ? Number(item.marks) : 2
            };
          });
        setBankItems(normalized);
        if (normalized.length === 0) {
          setSourceTab('curriculum');
        }
      })
      .catch(() => {
        if (active) {
          setBankItems([]);
          setSourceTab('curriculum');
        }
      })
      .finally(() => {
        if (active) setIsLoadingBank(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, initialCourseId, initialGroupId, groups, courses]);

  const curriculumQuestions = useMemo<UnifiedBankQuestion[]>(() => {
    const out: UnifiedBankQuestion[] = [];
    for (const pkg of ICT_CURRICULUM_DATA) {
      if (selectedCurriculumPkgId !== 'all' && pkg.id !== selectedCurriculumPkgId) continue;
      (pkg.questions || []).forEach((q: any, idx: number) => {
        const rawType = String(q.questionType || 'mcq').toLowerCase();
        const qType: UnifiedBankQuestion['questionType'] =
          rawType === 'true_false'
            ? 'true_false'
            : rawType === 'fill_blanks'
              ? 'fill_blanks'
              : rawType === 'short_answer'
                ? 'short_answer'
                : 'mcq';
        out.push({
          uid: `curr:${pkg.id}:${q.id || idx}`,
          source: 'curriculum',
          sourceLabel: pkg.title || pkg.gradeLevel || pkg.id,
          subject: pkg.gradeLevel || pkg.title || 'تكنولوجيا المعلومات',
          questionType: qType,
          questionText: String(q.questionText || '').trim(),
          options: Array.isArray(q.options) ? q.options.map(String) : qType === 'true_false' ? ['صح', 'خطأ'] : [],
          correctAnswer: String(q.correctAnswer ?? ''),
          explanation: q.explanation ? String(q.explanation) : '',
          marks: Number(q.marks) > 0 ? Number(q.marks) : 2
        });
      });
    }
    return out;
  }, [selectedCurriculumPkgId]);

  const allQuestionsMap = useMemo(() => {
    const map = new Map<string, UnifiedBankQuestion>();
    bankItems.forEach((q) => map.set(q.uid, q));
    for (const pkg of ICT_CURRICULUM_DATA) {
      (pkg.questions || []).forEach((q: any, idx: number) => {
        const uid = `curr:${pkg.id}:${q.id || idx}`;
        const rawType = String(q.questionType || 'mcq').toLowerCase();
        const qType: UnifiedBankQuestion['questionType'] =
          rawType === 'true_false'
            ? 'true_false'
            : rawType === 'fill_blanks'
              ? 'fill_blanks'
              : rawType === 'short_answer'
                ? 'short_answer'
                : 'mcq';
        map.set(uid, {
          uid,
          source: 'curriculum',
          sourceLabel: pkg.title || pkg.gradeLevel || pkg.id,
          subject: pkg.gradeLevel || pkg.title || 'تكنولوجيا المعلومات',
          questionType: qType,
          questionText: String(q.questionText || '').trim(),
          options: Array.isArray(q.options) ? q.options.map(String) : qType === 'true_false' ? ['صح', 'خطأ'] : [],
          correctAnswer: String(q.correctAnswer ?? ''),
          explanation: q.explanation ? String(q.explanation) : '',
          marks: Number(q.marks) > 0 ? Number(q.marks) : 2
        });
      });
    }
    return map;
  }, [bankItems]);

  const bankSubjects = useMemo(() => {
    const set = new Set<string>();
    bankItems.forEach((q) => {
      if (q.subject) set.add(q.subject);
    });
    return Array.from(set);
  }, [bankItems]);

  const visibleQuestions = useMemo(() => {
    const base = sourceTab === 'bank' ? bankItems : curriculumQuestions;
    const qLower = searchQuery.trim().toLowerCase();
    return base.filter((q) => {
      if (sourceTab === 'bank' && subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      if (typeFilter !== 'all' && q.questionType !== typeFilter) return false;
      if (qLower) {
        const hay = `${q.questionText} ${q.subject} ${q.sourceLabel} ${q.options.join(' ')}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [sourceTab, bankItems, curriculumQuestions, subjectFilter, typeFilter, searchQuery]);

  const selectedQuestions = useMemo(
    () => selectedIds.map((id) => allQuestionsMap.get(id)).filter(Boolean) as UnifiedBankQuestion[],
    [selectedIds, allQuestionsMap]
  );

  const totalMarks = useMemo(
    () => selectedQuestions.reduce((acc, q) => acc + (Number(q.marks) || 2), 0),
    [selectedQuestions]
  );

  if (!isOpen) return null;

  const toggleQuestion = (uid: string) => {
    setSelectedIds((prev) => (prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]));
  };

  const handleQuickPickRandom = (count: number) => {
    const pool = visibleQuestions.filter((q) => !selectedIds.includes(q.uid));
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const picked = shuffled.slice(0, count).map((q) => q.uid);
    setSelectedIds((prev) => [...prev, ...picked]);
  };

  const handleSelectAllVisible = () => {
    const visIds = visibleQuestions.map((q) => q.uid);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visIds])));
  };

  const handleCreateExam = async (broadcastImmediately: boolean) => {
    if (selectedQuestions.length === 0) {
      setErrorMsg('اختر سؤالاً واحداً على الأقل من بنك الأسئلة أو بنك المناهج.');
      return;
    }
    const targetCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];
    const targetGroup = groups.find((g) => g.id === selectedGroupId);
    const resolvedTitle =
      examTitle.trim() ||
      `اختبار بنك الأسئلة — ${targetGroup?.name || targetCourse?.name || 'المعمل'} (${selectedQuestions.length} أسئلة)`;

    setIsPublishing(true);
    setErrorMsg('');
    try {
      const res = await api.createFullExam({
        exam: {
          title: resolvedTitle,
          courseId: selectedCourseId || targetCourse?.id || '',
          groupId: selectedGroupId || undefined,
          examDate: new Date().toISOString().split('T')[0],
          durationMinutes: Math.max(5, Number(durationMinutes) || 20),
          totalMarks: Math.max(1, totalMarks),
          passingMarks: Math.max(1, Math.ceil(totalMarks * 0.5)),
          instructions: 'يرجى قراءة كل سؤال بعناية والإجابة قبل انتهاء الوقت.',
          policy: {
            shuffleQuestions,
            shuffleOptions,
            instantResults: true,
            issueCertificateOnPass: true
          },
          status: 'ongoing'
        } as any,
        questions: selectedQuestions.map((q) => ({
          questionType: q.questionType,
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || '',
          sourceRef: q.sourceLabel || undefined,
          marks: q.marks || 2
        }))
      });

      if (res?.success && res?.exam) {
        if (onExamCreated) onExamCreated(res.exam);
        if (broadcastImmediately && onBroadcastToLab) {
          onBroadcastToLab(res.exam);
        }
        onClose();
      } else {
        setErrorMsg('تعذر حفظ الاختبار — حاول مرة أخرى.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء إنشاء الاختبار');
    } finally {
      setIsPublishing(false);
    }
  };

  const modalContent = (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[135] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
      onClick={onClose}
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden transition-all duration-150 ${
          isFullscreen
            ? 'w-screen h-[100dvh] max-w-none rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-7xl h-[92dvh] rounded-2xl sm:rounded-3xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-gradient-to-l from-indigo-600 via-violet-600 to-purple-700 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-black truncate">
                بناء اختبار من بنك الأسئلة والمناهج الجاهزة
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100 truncate">
                اختر الأسئلة يدوياً أو عشوائياً وأرسلها فوراً لأجهزة المعمل — أو انتقل للكتب المرفوعة
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {onOpenBookUpload && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBookUpload();
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>استخراج من كتاب PDF</span>
              </button>
            )}
            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen((v) => !v)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
              title={isFullscreen ? 'تصغير للوضع العادي' : 'تكبير لملء الشاشة بالكامل'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span>{isFullscreen ? 'حجم عادي' : 'ملء الشاشة'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/15 text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-6 space-y-4">
          {/* Exam Metadata Strip */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="md:col-span-5">
              <label className="block text-xs font-black text-slate-700 dark:text-slate-300 mb-1.5">
                عنوان الاختبار
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="مثال: اختبار تقييم الوحدة الأولى — المعمل"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-black text-slate-700 dark:text-slate-300 mb-1.5">
                الدورة / الصف
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-black text-slate-700 dark:text-slate-300 mb-1.5">
                المجموعة / المدة (دقيقة)
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
                >
                  <option value="">كل المجموعات</option>
                  {buildStructuredGroupOptgroups(groups, courses).map((sec) => (
                    <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                      {sec.groups.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 20)}
                  className="w-20 px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-black text-center text-slate-900 dark:text-white"
                  title="مدة الاختبار بالدقائق"
                />
              </div>
            </div>
          </div>

          {/* Source Tabs + Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setSourceTab('bank')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'bank'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>بنك أسئلة المركز ({bankItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('curriculum')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'curriculum'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>بنك المناهج الجاهز ({ICT_CURRICULUM_DATA.length} صفوف)</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleQuickPickRandom(5)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 text-[11px] font-black flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" /> +5 عشوائي
              </button>
              <button
                type="button"
                onClick={() => handleQuickPickRandom(10)}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/40 text-[11px] font-black flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3 h-3" /> +10 عشوائي
              </button>
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 text-[11px] font-black cursor-pointer"
              >
                تحديد الكل ({visibleQuestions.length})
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> تفريغ ({selectedIds.length})
                </button>
              )}
            </div>
          </div>

          {/* Search + Dropdown Filter Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في نص السؤال أو الإجابات..."
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>

            {sourceTab === 'bank' ? (
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="all">كل المواد والصفوف</option>
                {bankSubjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ) : (
              <select
                value={selectedCurriculumPkgId}
                onChange={(e) => setSelectedCurriculumPkgId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="all">كل صفوف المناهج</option>
                {ICT_CURRICULUM_DATA.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.title} ({pkg.questions?.length || 0} سؤال)
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="all">كل أنواع الأسئلة</option>
                <option value="mcq">اختيار من متعدد</option>
                <option value="true_false">صح وخطأ</option>
                <option value="fill_blanks">أكمل الفراغ</option>
                <option value="short_answer">إجابة قصيرة</option>
              </select>
            </div>
          </div>

          {/* Questions List — flows smoothly in outer scrollable body, 2 columns on wide screens */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pb-2">
            {isLoadingBank && sourceTab === 'bank' ? (
              <div className="lg:col-span-2 py-12 text-center text-sm font-bold text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جاري تحميل بنك الأسئلة...</span>
              </div>
            ) : visibleQuestions.length === 0 ? (
              <div className="lg:col-span-2 py-12 text-center text-sm font-bold text-slate-500 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                <p>
                  {sourceTab === 'bank'
                    ? 'لا توجد أسئلة مطابقة في بنك أسئلة المركز حالياً — يمكنك التبديل لبنك المناهج الجاهز أو استخراج أسئلة من كتاب PDF.'
                    : 'لا توجد أسئلة مطابقة لبحثك.'}
                </p>
                {sourceTab === 'bank' && (
                  <button
                    type="button"
                    onClick={() => setSourceTab('curriculum')}
                    className="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-black cursor-pointer"
                  >
                    عرض بنك المناهج الجاهز
                  </button>
                )}
              </div>
            ) : (
              visibleQuestions.map((q) => {
                const isSelected = selectedIds.includes(q.uid);
                return (
                  <button
                    key={q.uid}
                    type="button"
                    onClick={() => toggleQuestion(q.uid)}
                    className={`w-full text-right p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 ring-2 ring-indigo-500/20'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                          {q.questionText}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-600 dark:text-slate-300 shrink-0">
                          {q.marks} د
                        </span>
                      </div>
                      {q.options.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {q.options.slice(0, 4).map((opt, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                opt === q.correctAnswer
                                  ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {opt}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="text-[10px] font-bold text-slate-400 flex items-center gap-2">
                        <span>{q.sourceLabel}</span>
                        <span>•</span>
                        <span>
                          {q.questionType === 'mcq'
                            ? 'اختيار من متعدد'
                            : q.questionType === 'true_false'
                              ? 'صح وخطأ'
                              : q.questionType === 'fill_blanks'
                                ? 'أكمل'
                                : 'إجابة قصيرة'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

        </div>

        {/* Footer Bar */}
        <div className="shrink-0 px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs font-black text-slate-700 dark:text-slate-200 flex-wrap">
            <span className="px-3 py-1 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200">
              المختار: {selectedQuestions.length} سؤال ({totalMarks} درجة)
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="rounded"
              />
              <span>خلط الأسئلة</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="rounded"
              />
              <span>خلط الاختيارات</span>
            </label>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              disabled={isPublishing || selectedQuestions.length === 0}
              onClick={() => handleCreateExam(false)}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-sm font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>حفظ في الاختبارات</span>
            </button>

            <button
              type="button"
              disabled={isPublishing || selectedQuestions.length === 0}
              onClick={() => handleCreateExam(true)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white text-sm font-black flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-md"
            >
              {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
              <span>حفظ وبث فوري على أجهزة المعمل</span>
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
