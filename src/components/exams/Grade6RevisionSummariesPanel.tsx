import React, { useEffect, useMemo, useState } from 'react';
import {
  Presentation,
  FileText,
  Download,
  CheckCircle2,
  Send,
  Sparkles,
  Eye,
  EyeOff,
  Loader2,
  BookOpen,
  Layers,
  X,
  GraduationCap,
  ShieldCheck,
  Languages,
  Printer,
  Radio,
  Share2
} from 'lucide-react';
import {
  ALL_REVISION_PACKS,
  RevisionExamModel,
  RevisionPack,
  buildInteractiveExamPayloadForModel,
  detectRevisionPackForContext,
  matchesRevisionPackGrade
} from '../../data/revisionPacksRegistry';
import { exportRevisionDeckToPptx } from '../../utils/revisionPptxExporter';
import { RevisionDeckSlideStage } from '../session/RevisionDeckSlideStage';
import {
  PrintableInteractiveExamPaper,
  PaperQuestion,
  renderStatementWithRedUnderline
} from './PrintableInteractiveExamPaper';
import { getStaffAuthHeaders } from '../../utils/authHeaders';
import { getGradeShortCode, isArabicTrackGroup } from '../../utils/groupHierarchy';
import { ACTIVE_GROUP_CHANGE_EVENT, getSavedActiveGroupId } from '../../utils/activeGroupSync';
import {
  getDeterministicRevisionModelId,
  saveExamsToLocalVault,
  saveLocalExamQuestions
} from '../../utils/localExamsVault';
import { audioService } from '../../services/audioService';
import { getPublicBaseUrl } from '../../utils/urlHelper';
import { Course, Exam, ExamQuestion, Group } from '../../types';

interface RevisionSummariesHubPanelProps {
  exams: Exam[];
  courses: Course[];
  groups: Group[];
  activeBranchId?: string;
  activeGroupId?: string | null;
  initialPackId?: string;
  onExamsCreated: () => Promise<void> | void;
  onExamBroadcasted?: (examId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const RevisionSummariesHubPanel: React.FC<RevisionSummariesHubPanelProps> = ({
  exams,
  courses,
  groups,
  activeBranchId,
  activeGroupId,
  initialPackId,
  onExamsCreated,
  onExamBroadcasted,
  onShowToast
}) => {
  const resolvePackIdFromGroup = (gid?: string | null): string | null => {
    if (!gid || gid === 'auto' || gid === 'all' || gid === 'all_branch') return null;
    const g = groups.find((item) => item.id === gid);
    if (!g) return null;
    const c = courses.find((item) => item.id === g.courseId);
    const matched = detectRevisionPackForContext(
      `${g.name || ''} ${(g as any).gradeLevel || ''} ${(g as any).grade || ''} ${c?.name || ''} ${(c as any)?.title || ''}`
    );
    return matched?.id || null;
  };

  const [selectedPackId, setSelectedPackId] = useState<string>(() => {
    if (initialPackId) return initialPackId;
    const fromProp = resolvePackIdFromGroup(activeGroupId || getSavedActiveGroupId());
    return fromProp || ALL_REVISION_PACKS[0].id;
  });

  // Auto-sync when parent active group changes
  useEffect(() => {
    const matchedId = resolvePackIdFromGroup(activeGroupId);
    if (matchedId) setSelectedPackId(matchedId);
  }, [activeGroupId, groups, courses]);

  useEffect(() => {
    const onGroupChanged = (ev: Event) => {
      const nextGid = (ev as CustomEvent)?.detail?.groupId;
      const matchedId = resolvePackIdFromGroup(nextGid);
      if (matchedId) setSelectedPackId(matchedId);
    };
    window.addEventListener(ACTIVE_GROUP_CHANGE_EVENT, onGroupChanged);
    return () => window.removeEventListener(ACTIVE_GROUP_CHANGE_EVENT, onGroupChanged);
  }, [groups, courses]);

  const activeGroupObj = useMemo(() => {
    const gid = activeGroupId || getSavedActiveGroupId();
    return groups.find((g) => g.id === gid) || null;
  }, [activeGroupId, groups]);

  const [selectedUnitIdx, setSelectedUnitIdx] = useState<number>(0);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [publishingAll, setPublishingAll] = useState(false);
  const [publishingModelId, setPublishingModelId] = useState<string | null>(null);
  const [broadcastingModelId, setBroadcastingModelId] = useState<string | null>(null);
  const [activeBroadcastExamId, setActiveBroadcastExamId] = useState<string | null>(null);
  const [previewModel, setPreviewModel] = useState<RevisionExamModel | null>(null);
  const [previewTab, setPreviewTab] = useState<'direct' | 'booklet'>('direct');
  const [previewLang, setPreviewLang] = useState<'en' | 'ar'>('en');
  const [previewShowAnswers, setPreviewShowAnswers] = useState<boolean>(false);
  const [bookletAnswers, setBookletAnswers] = useState<Record<string, string>>({});
  const [exportingFullPptx, setExportingFullPptx] = useState(false);
  const [modelCategoryFilter, setModelCategoryFilter] = useState<'all' | 'guided' | 'revision'>('all');
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [cloudModels, setCloudModels] = useState<Array<RevisionExamModel & { gradeKey?: string; source?: string }>>([]);

  const loadCloudModels = async () => {
    try {
      const resp = await fetch('/api/revision-models').then((r) => r.json()).catch(() => null);
      if (resp?.success && Array.isArray(resp.models)) {
        setCloudModels(resp.models);
      }
    } catch {
      // Silent background read
    }
  };

  useEffect(() => {
    loadCloudModels();
  }, []);

  // Silent automatic background sync: whenever built-in revision packs change in code,
  // mirror them once to Cloudflare D1 (/api/revision-models) automatically with ZERO buttons.
  useEffect(() => {
    let cancelled = false;
    const staffHeaders = getStaffAuthHeaders(true);
    if (!staffHeaders || !('Authorization' in staffHeaders) && !('x-staff-token' in staffHeaders)) {
      return;
    }
    const sig = ALL_REVISION_PACKS.map(
      (p) => `${p.gradeKey}:${p.models.length}:${p.models.reduce((s, m) => s + (m.questions?.length || 0), 0)}`
    ).join('|');
    const storageKey = 'nagah_auto_rev_models_synced_sig_v2';
    try {
      if (localStorage.getItem(storageKey) === sig) return;
    } catch {}

    (async () => {
      try {
        let allOk = true;
        for (const pack of ALL_REVISION_PACKS) {
          if (cancelled) return;
          const payloadModels = pack.models.map((m) => ({
            ...m,
            gradeKey: pack.gradeKey,
            gradeLabel: pack.gradeLabel,
            deterministicId:
              m.deterministicId || getDeterministicRevisionModelId(pack.gradeKey, m.modelNumber, m.category),
            source: 'builtin_auto_sync'
          }));
          const res = await fetch('/api/revision-models', {
            method: 'POST',
            headers: staffHeaders,
            body: JSON.stringify({
              gradeKey: pack.gradeKey,
              gradeLabel: pack.gradeLabel,
              courseId: `crs-${pack.gradeKey}`,
              branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1',
              syncToExams: false,
              models: payloadModels
            })
          }).then((r) => r.json()).catch(() => null);
          if (!res?.success) allOk = false;
        }
        if (allOk && !cancelled) {
          try {
            localStorage.setItem(storageKey, sig);
          } catch {}
          await loadCloudModels();
        }
      } catch {
        // Silent background sync — never interrupt trainer workflow
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeBranchId]);

  useEffect(() => {
    let active = true;
    fetch('/api/lab/active-activity/status')
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const exId = d?.activity?.platform === 'NagahExam' ? String(d.activity.examId || '') : '';
        setActiveBroadcastExamId(exId || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activePack: RevisionPack = useMemo(
    () => ALL_REVISION_PACKS.find((p) => p.id === selectedPackId) || ALL_REVISION_PACKS[0],
    [selectedPackId]
  );

  const mergedPackModels: RevisionExamModel[] = useMemo(() => {
    const map = new Map<string, RevisionExamModel>();
    for (const m of activePack.models) {
      const detId = m.deterministicId || getDeterministicRevisionModelId(activePack.gradeKey, m.modelNumber, m.category);
      map.set(detId, m);
    }
    const targetGrade = String(activePack.gradeKey || '').trim().toLowerCase();
    for (const cm of cloudModels) {
      if (String(cm?.gradeKey || '').trim().toLowerCase() !== targetGrade) continue;
      if (!Array.isArray(cm.questions) || cm.questions.length === 0) continue;
      const detId = cm.deterministicId || cm.id;
      if (detId) map.set(detId, cm);
    }
    return Array.from(map.values()).sort((a, b) => {
      const catRank = (c?: string) => (c === 'guided' ? 0 : 1);
      if (catRank(a.category) !== catRank(b.category)) return catRank(a.category) - catRank(b.category);
      return (a.modelNumber || 0) - (b.modelNumber || 0);
    });
  }, [activePack, cloudModels]);

  // Strict per-grade filtering: each pack ONLY matches its own grade's courses & groups!
  const matchedCourses = useMemo(
    () =>
      courses.filter((c) =>
        matchesRevisionPackGrade(
          activePack.gradeKey,
          `${c.name || ''} ${(c as any).title || ''} ${(c as any).grade || ''} ${(c as any).gradeLabel || ''}`
        )
      ),
    [courses, activePack.gradeKey]
  );

  const matchedGroups = useMemo(
    () =>
      groups.filter(
        (g) =>
          matchesRevisionPackGrade(
            activePack.gradeKey,
            `${g.name || ''} ${(g as any).grade || ''} ${(g as any).gradeLabel || ''} ${(g as any).gradeLevel || ''}`
          ) || matchedCourses.some((c) => c.id === g.courseId)
      ),
    [groups, matchedCourses, activePack.gradeKey]
  );

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');

  useEffect(() => {
    setSelectedUnitIdx(0);
    setSlideIdx(0);
    setModelCategoryFilter('all');
    setSelectedCourseId(matchedCourses[0]?.id || courses[0]?.id || '');
  }, [activePack.id, matchedCourses, courses]);

  const effectiveCourseId = selectedCourseId || matchedCourses[0]?.id || courses[0]?.id || '';

  const publishedModelTitleSet = useMemo(() => {
    const set = new Set<string>();
    exams.forEach((ex) => {
      const t = String(ex.title || '').trim().toLowerCase();
      if (t) set.add(t);
    });
    return set;
  }, [exams]);

  const activeUnit = activePack.units[selectedUnitIdx] || activePack.units[0];
  const totalLessonsCount = useMemo(
    () => activePack.units.reduce((sum, u) => sum + u.lessons.length, 0),
    [activePack]
  );

  const openModelPreview = (model: RevisionExamModel, mode: 'direct' | 'booklet' = 'direct') => {
    const isArGroup = isArabicTrackGroup(
      `${activeGroupObj?.name || ''} ${matchedGroups[0]?.name || ''}`
    );
    setPreviewModel(model);
    setPreviewTab(mode);
    setPreviewLang(isArGroup ? 'ar' : 'en');
    setPreviewShowAnswers(false);
    setBookletAnswers({});
  };

  const localizedBookletQuestions: PaperQuestion[] = useMemo(() => {
    if (!previewModel) return [];
    return previewModel.questions.map((q) => {
      const isAr = previewLang === 'ar';
      const opts =
        q.type === 'true_false'
          ? isAr
            ? ['صح', 'خطأ']
            : ['True', 'False']
          : isAr && Array.isArray(q.optionsAr) && q.optionsAr.length > 0
          ? q.optionsAr
          : q.options;
      const canonicalAns = q.correctAnswerEn || q.correctAnswer || '';
      const correctIdx = q.options.findIndex((o) => o === canonicalAns);
      const localizedCorrect =
        q.type === 'true_false'
          ? isAr
            ? /^true$/i.test(canonicalAns)
              ? 'صح'
              : 'خطأ'
            : canonicalAns
          : isAr && q.correctAnswerAr
          ? q.correctAnswerAr
          : isAr && correctIdx >= 0 && q.optionsAr?.[correctIdx]
          ? q.optionsAr[correctIdx]
          : canonicalAns;
      const qType =
        q.type === 'mcq' ||
        q.type === 'true_false' ||
        q.type === 'scientific_term' ||
        q.type === 'correct_underlined' ||
        q.type === 'short_answer'
          ? q.type
          : 'mcq';
      return {
        id: q.id,
        questionType: qType,
        questionText: isAr && q.textAr ? q.textAr : q.text,
        questionTextEn: q.text,
        questionTextAr: q.textAr,
        options: opts,
        optionsEn: q.options,
        optionsAr: q.optionsAr,
        correctAnswer: localizedCorrect,
        ...(q.underlinedWord ? { underlinedWord: q.underlinedWord } : {}),
        ...(q.underlinedWordAr ? { underlinedWordAr: q.underlinedWordAr } : {}),
        ...(Array.isArray(q.keywords) && q.keywords.length > 0 ? { keywords: q.keywords } : {}),
        marks: 1,
        explanation: q.explanationAr || '',
        lessonTitle: `Lesson ${q.lesson}`,
        unitNumber: q.unit
      };
    });
  }, [previewModel, previewLang]);

  const publishSingleModel = async (
    model: RevisionExamModel,
    targetGroupId?: string,
    silent = false
  ): Promise<{ ok: boolean; exam?: Exam; questions?: ExamQuestion[] }> => {
    const fallbackCourseId = effectiveCourseId || courses[0]?.id || 'course-default';
    if (!effectiveCourseId && courses.length === 0) {
      if (!silent) onShowToast(`اختر دورة ${activePack.gradeLabel} أولاً لنشر النموذج عليها`, 'warning');
      return { ok: false };
    }
    const detId =
      model.deterministicId ||
      getDeterministicRevisionModelId(activePack.gradeKey, model.modelNumber, model.category);
    const payload = buildInteractiveExamPayloadForModel(model, {
      courseId: fallbackCourseId,
      groupId: targetGroupId,
      branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1'
    });
    const res = await fetch('/api/exams/create-full', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({
        ...payload,
        exam: { ...payload.exam, id: detId }
      })
    }).then((r) => r.json()).catch(() => null);
    if (!res?.success) {
      if (!silent) onShowToast(res?.error || `تعذر نشر ${model.title}`, 'error');
      return { ok: false };
    }
    const savedExam: Exam = res.exam || ({ ...payload.exam, id: detId } as Exam);
    const savedQs: ExamQuestion[] = payload.questions.map((q, idx) => ({
      id: `${savedExam.id}-q-${idx + 1}`,
      examId: savedExam.id,
      ...q
    } as ExamQuestion));
    saveExamsToLocalVault([savedExam]);
    saveLocalExamQuestions(savedExam.id, savedQs);
    return { ok: true, exam: savedExam, questions: savedQs };
  };

  const handleStopModelBroadcast = async () => {
    try {
      const res = await fetch('/api/lab/active-activity/clear', {
        method: 'POST',
        headers: getStaffAuthHeaders(true)
      }).then((r) => r.json()).catch(() => null);
      if (res?.success) {
        setActiveBroadcastExamId(null);
        onShowToast('تم إيقاف البث المباشر للاختبار على شاشات المعمل', 'info');
      } else {
        onShowToast(res?.error || 'تعذر إيقاف البث حالياً', 'error');
      }
    } catch {
      onShowToast('تعذر الاتصال بالسيرفر لإيقاف البث', 'error');
    }
  };

  const handleBroadcastModelNow = async (model: RevisionExamModel) => {
    setBroadcastingModelId(model.id);
    try {
      const targetGroup = activeGroupObj || matchedGroups[0] || null;
      const ensured = await publishSingleModel(model, targetGroup?.id, true);
      const detId =
        model.deterministicId ||
        getDeterministicRevisionModelId(activePack.gradeKey, model.modelNumber, model.category);
      const examObj = ensured.exam || exams.find((e) => e.id === detId || String(e.title || '').trim().toLowerCase() === model.title.toLowerCase());
      const finalExamId = examObj?.id || detId;
      const payload = buildInteractiveExamPayloadForModel(model, {
        courseId: effectiveCourseId || courses[0]?.id || 'course-default',
        groupId: targetGroup?.id,
        branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1'
      });
      const sanitizedQs = payload.questions.slice(0, 60).map((q: any, idx: number) => ({
        id: `${finalExamId}-q-${idx + 1}`,
        questionType: q.questionType || 'mcq',
        questionText: String(q.questionText || '').slice(0, 1500),
        options: Array.isArray(q.options) ? q.options.slice(0, 10) : [],
        ...(Array.isArray(q.optionsEn) && q.optionsEn.length > 0 ? { optionsEn: q.optionsEn.slice(0, 10) } : {}),
        ...(Array.isArray(q.optionsAr) && q.optionsAr.length > 0 ? { optionsAr: q.optionsAr.slice(0, 10) } : {}),
        ...(q.underlinedWord ? { underlinedWord: String(q.underlinedWord) } : {}),
        ...(q.underlinedWordAr ? { underlinedWordAr: String(q.underlinedWordAr) } : {}),
        ...(Array.isArray(q.keywords) && q.keywords.length > 0 ? { keywords: q.keywords } : {}),
        marks: Number(q.marks) || 1,
        ...(q.questionTranslationAr ? { questionTranslationAr: String(q.questionTranslationAr) } : {})
      }));
      const res = await fetch('/api/lab/active-activity/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          title: model.title,
          platform: 'NagahExam',
          url: `/?view=interactive-exam&examId=${encodeURIComponent(finalExamId)}`,
          examId: finalExamId,
          groupId: targetGroup?.id || undefined,
          groupName: targetGroup?.name || undefined,
          courseId: effectiveCourseId || undefined,
          gradeKey: activePack.gradeKey,
          gradeLabel: activePack.gradeLabel,
          mode: 'live',
          examSnapshot: {
            exam: {
              id: finalExamId,
              title: model.title,
              courseId: effectiveCourseId || courses[0]?.id || 'course-default',
              groupId: targetGroup?.id || undefined,
              grade: activePack.gradeKey,
              gradeLabel: activePack.gradeLabel,
              durationMinutes: model.durationMinutes || 20,
              totalMarks: payload.exam.totalMarks || model.questions.length,
              passingMarks: payload.exam.passingMarks || Math.ceil(model.questions.length * 0.5),
              instructions: payload.exam.instructions,
              language: payload.exam.language || 'en',
              policy: payload.exam.policy
            },
            questions: sanitizedQs
          }
        })
      }).then((r) => r.json()).catch(() => null);

      if (res?.success) {
        setActiveBroadcastExamId(finalExamId);
        audioService.playFanfare();
        await onExamsCreated();
        onShowToast(
          `🚀 تم بث "${model.title}" مباشرة على شاشات طلاب ${targetGroup?.name || activePack.gradeLabel}!`,
          'success'
        );
        onExamBroadcasted?.(finalExamId);
      } else {
        onShowToast(res?.error || 'تعذر بث النموذج على شاشات المعمل', 'error');
      }
    } finally {
      setBroadcastingModelId(null);
    }
  };

  const handlePublishOneModel = async (model: RevisionExamModel) => {
    setPublishingModelId(model.id);
    try {
      const targets = matchedGroups.length > 0 ? matchedGroups : [null];
      let created = 0;
      for (const g of targets) {
        const alreadyExists = exams.some(
          (ex) =>
            String(ex.title || '').trim().toLowerCase() === model.title.toLowerCase() &&
            ((g && ex.groupId === g.id) || (!g && !ex.groupId))
        );
        if (alreadyExists) continue;
        const result = await publishSingleModel(model, g?.id, targets.length > 1);
        if (result.ok) created += 1;
      }
      await onExamsCreated();
      onShowToast(
        created > 0
          ? `تم نشر "${model.title}" بنجاح (${created} مجموعة · ${activePack.gradeLabel})`
          : `"${model.title}" منشور بالفعل لجميع مجموعات ${activePack.gradeLabel}`,
        'success'
      );
    } finally {
      setPublishingModelId(null);
    }
  };

  const handlePublishAllModels = async () => {
    if (!effectiveCourseId) {
      onShowToast(`يرجى اختيار دورة ${activePack.gradeLabel} أولاً`, 'warning');
      return;
    }
    setPublishingAll(true);
    try {
      const targets = matchedGroups.length > 0 ? matchedGroups : [null];
      let createdCount = 0;
      let skippedCount = 0;

      for (const model of mergedPackModels) {
        for (const g of targets) {
          const exists = exams.some(
            (ex) =>
              String(ex.title || '').trim().toLowerCase() === model.title.toLowerCase() &&
              ((g && ex.groupId === g.id) || (!g && !ex.groupId))
          );
          if (exists) {
            skippedCount += 1;
            continue;
          }
          const result = await publishSingleModel(model, g?.id, true);
          if (result.ok) createdCount += 1;
        }
      }
      await onExamsCreated();
      onShowToast(
        createdCount > 0
          ? `تم نشر وتوزيع ${createdCount} نموذج تفاعلي لـ ${activePack.gradeLabel} بنجاح${skippedCount > 0 ? ` (وتم تخطي ${skippedCount} موجود مسبقاً)` : ''}`
          : `جميع النماذج الـ ${mergedPackModels.length} منشورة وموزعة بالفعل على مجموعات ${activePack.gradeLabel}`,
        'success'
      );
    } finally {
      setPublishingAll(false);
    }
  };

  const handleExportFullDeck = async () => {
    setExportingFullPptx(true);
    try {
      const allSlides = activePack.units.flatMap((u) => u.allSlides);
      await exportRevisionDeckToPptx(
        `ICT_${activePack.gradeKey}_Term1_Full_Final_Revision.pptx`,
        allSlides
      );
      onShowToast(
        `تم تنزيل ملف الباوربوينت الكامل لـ ${activePack.gradeLabel} (${totalLessonsCount} درساً)`,
        'success'
      );
    } finally {
      setExportingFullPptx(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* COMPACT BRIGHT LIGHT-MODE HEADER + GRADE SELECTOR (NO DARK BANNER!) */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-800 border border-indigo-200/80 dark:border-slate-700 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Compact Grade Select + Short Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300">
              <GraduationCap className="w-4 h-4" />
              <span>الصف:</span>
            </div>

            <select
              value={activePack.id}
              onChange={(e) => setSelectedPackId(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-800 dark:text-white cursor-pointer"
            >
              {ALL_REVISION_PACKS.map((p) => (
                <option key={p.id} value={p.id}>
                  {getGradeShortCode(p.gradeKey)} — {p.gradeLabel}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              {ALL_REVISION_PACKS.map((p) => {
                const isSelected = p.id === activePack.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPackId(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-colors border ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {getGradeShortCode(p.gradeKey)}
                  </button>
                );
              })}
            </div>

            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2 py-1 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{matchedGroups.length > 0 ? `${matchedGroups.length} مجموعة` : activePack.gradeLabel}</span>
            </span>
          </div>

          {/* Full Memo / Booklet Sharing Toolbar */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <button
              type="button"
              disabled={Boolean(broadcastingModelId) || activePack.models.length === 0}
              onClick={() => {
                const firstModel = activePack.models[0];
                if (firstModel) handleBroadcastModelNow(firstModel);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              title="بث المذكرة / النموذج مباشرة لشاشات الطلاب في المعمل"
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>بث لمعمل الطالب</span>
            </button>

            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                `السلام عليكم ورحمة الله وبركاته 🌟\nإليكم مذكرة وملخصات المراجعة النهائية — ${activePack.titleAr}\n📄 رابط المذكرة PDF:\n${activePack.sourcePdfUrl.startsWith('http') ? activePack.sourcePdfUrl : `${getPublicBaseUrl()}${activePack.sourcePdfUrl}`}\nبالتوفيق لأبطالنا!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-black flex items-center justify-center gap-1.5"
              title="مشاركة رابط المذكرة مباشرة عبر واتساب"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>مشاركة واتساب</span>
            </a>

            <a
              href={activePack.sourcePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black flex items-center justify-center gap-1.5"
              title="فتح أو تحميل أو طباعة المذكرة بصيغة PDF"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>تحميل / طباعة PDF</span>
            </a>

            <button
              type="button"
              onClick={handleExportFullDeck}
              disabled={exportingFullPptx}
              className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              title="تصدير جميع شرائح الملخص كملف باوربوينت قابل للتعديل"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{exportingFullPptx ? 'جاري التجهيز...' : 'تصدير PowerPoint'}</span>
            </button>
          </div>
        </div>

        {/* Light Summary Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/70">
          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
            {activePack.titleAr}
          </div>
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {totalLessonsCount} درس · {activePack.allQuestions.length} سؤال موثّق · {activePack.models.length} نماذج · ترجمة فورية عربي/EN
          </div>
        </div>
      </div>

      {/* SECTION 1: POWERPOINT VISUAL SUMMARY DECKS */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <Presentation className="w-5 h-5 text-orange-600" />
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                ملخصات الدروس — عروض باوربوينت ({getGradeShortCode(activePack.gradeKey)})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                وضع معاينة أو عرض ملء الشاشة مع أدوات الرسم والليزر وتنزيل ملف .pptx
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {activePack.units.map((u, idx) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedUnitIdx(idx);
                  setSlideIdx(0);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-colors ${
                  selectedUnitIdx === idx
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700'
                }`}
              >
                {u.lectureLabelAr} ({u.lessons.length} دروس)
              </button>
            ))}
          </div>
        </div>

        <RevisionDeckSlideStage
          slides={activeUnit.allSlides}
          activeSlideIndex={slideIdx}
          onChangeSlideIndex={setSlideIdx}
          deckTitle={activeUnit.titleAr}
          pptxFileName={`ICT_${activePack.gradeKey}_Term1_Part${activeUnit.unitNumber}_Summary.pptx`}
          sourcePdfUrl={activePack.sourcePdfUrl}
          broadcastMeta={{
            groupId: activeGroupObj?.id || undefined,
            groupName: activeGroupObj?.name || undefined,
            courseId: effectiveCourseId || undefined,
            gradeKey: activePack.gradeKey,
            gradeLabel: activePack.gradeLabel,
            branchId: activeBranchId || 'global'
          }}
        />
      </div>

      {/* SECTION 2: OFFICIAL INTERACTIVE BOOKLET EXAM MODELS */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                نماذج الاختبارات ({mergedPackModels.length} نماذج · {getGradeShortCode(activePack.gradeKey)})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                معاينة مباشرة أو ورقة بوكليت جاهزة للطباعة — تُزامَن تلقائياً في الخلفية مع قاعدة البيانات والمعمل والديسك توب
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={effectiveCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              title={`دورة ${activePack.gradeLabel} المستهدفة`}
            >
              {courses.length === 0 && <option value="">لا توجد دورات</option>}
              {(matchedCourses.length > 0 ? matchedCourses : courses).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handlePublishAllModels}
              disabled={publishingAll}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {publishingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>
                {publishingAll
                  ? `جاري نشر الـ ${mergedPackModels.length} نماذج...`
                  : `نشر الـ ${mergedPackModels.length} نماذج (${matchedGroups.length > 0 ? `${matchedGroups.length} مجموعة` : getGradeShortCode(activePack.gradeKey)})`}
              </span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs (Guided vs Converted Revision) */}
        {(() => {
          const guidedCount = mergedPackModels.filter((m) => m.category === 'guided').length;
          const revisionCount = mergedPackModels.filter((m) => m.category === 'revision').length;
          const hasCategories = guidedCount > 0 || revisionCount > 0;
          if (!hasCategories) return null;
          return (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <button
                type="button"
                onClick={() => setModelCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                  modelCategoryFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
              >
                الكل ({mergedPackModels.length})
              </button>
              {guidedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setModelCategoryFilter('guided')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                    modelCategoryFilter === 'guided'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:border-teal-400'
                  }`}
                >
                  النماذج الاسترشادية (النظام الجديد — 4 أقسام) ({guidedCount})
                </button>
              )}
              {revisionCount > 0 && (
                <button
                  type="button"
                  onClick={() => setModelCategoryFilter('revision')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                    modelCategoryFilter === 'revision'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:border-indigo-400'
                  }`}
                >
                  نماذج المراجعة النهائية المحوّلة (4 أقسام) ({revisionCount})
                </button>
              )}
            </div>
          );
        })()}

        {/* Multi-Select Batch Bar & Model Cards Grid */}
        {(() => {
          const visibleModels = mergedPackModels.filter((m) =>
            modelCategoryFilter === 'all'
              ? true
              : modelCategoryFilter === 'guided'
              ? m.category === 'guided'
              : m.category === 'revision'
          );
          const visibleIds = visibleModels.map((m) => m.id);
          const selectedVisibleCount = selectedModelIds.filter((id) => visibleIds.includes(id)).length;
          const allVisibleSelected = visibleModels.length > 0 && selectedVisibleCount === visibleModels.length;
          const selectedModelsList = mergedPackModels.filter((m) => selectedModelIds.includes(m.id));

          const buildModelsShareMessage = () => {
            const base = getPublicBaseUrl();
            const lines = selectedModelsList.map((m, idx) => {
              const det = m.deterministicId || getDeterministicRevisionModelId(activePack.gradeKey, m.modelNumber, m.category);
              const existing = exams.find(
                (ex) => String(ex.id) === det || String(ex.title || '').trim().toLowerCase() === m.title.toLowerCase()
              );
              return `${idx + 1}. ${m.title}\n${base}/?view=interactive-exam&examId=${encodeURIComponent(existing?.id || det)}`;
            });
            return `السلام عليكم\nإليكم روابط نماذج الاختبارات التفاعلية (${selectedModelsList.length} نماذج):\n\n${lines.join('\n\n')}\n\nبالتوفيق لأبطالنا!`;
          };

          return (
            <div className="space-y-2.5">
              {visibleModels.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5">
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={() => {
                          if (allVisibleSelected) {
                            setSelectedModelIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
                          } else {
                            setSelectedModelIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                          }
                        }}
                        className="w-3.5 h-3.5 rounded accent-teal-600 cursor-pointer"
                      />
                      <span>{allVisibleSelected ? 'إلغاء تحديد الكل' : `تحديد الكل (${visibleModels.length})`}</span>
                    </label>
                    {selectedModelsList.length > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-[10.5px] font-black border border-teal-200 dark:border-teal-800">
                        محدد: {selectedModelsList.length}
                      </span>
                    )}
                  </div>

                  {selectedModelsList.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(buildModelsShareMessage());
                          onShowToast(`تم نسخ روابط (${selectedModelsList.length}) نماذج بنجاح!`, 'success');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>نسخ الروابط ({selectedModelsList.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const msg = buildModelsShareMessage();
                          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>إرسال عبر واتساب ({selectedModelsList.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedModelIds([])}
                        className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>إلغاء</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {visibleModels.map((model) => {
                  const detId =
                    model.deterministicId ||
                    getDeterministicRevisionModelId(activePack.gradeKey, model.modelNumber, model.category);
                  const matchingExam = exams.find(
                    (ex) =>
                      String(ex.id) === detId ||
                      String(ex.title || '').trim().toLowerCase() === model.title.toLowerCase()
                  );
                  const isPublished = Boolean(matchingExam) || publishedModelTitleSet.has(model.title.toLowerCase());
                  const isLiveNow = Boolean(
                    activeBroadcastExamId &&
                      (activeBroadcastExamId === detId || (matchingExam && activeBroadcastExamId === matchingExam.id))
                  );
                  const isBusy = publishingModelId === model.id;
                  const isBroadcastBusy = broadcastingModelId === model.id;
                  const isGuided = model.category === 'guided';
                  const isModelChecked = selectedModelIds.includes(model.id);
                  const mcqCount = model.questions.filter((q) => q.type === 'mcq').length;
                  const tfCount = model.questions.filter((q) => q.type === 'true_false').length;
                  const sciCount = model.questions.filter((q) => q.type === 'scientific_term').length;
                  const corrCount = model.questions.filter((q) => q.type === 'correct_underlined').length;
                  const saCount = model.questions.filter((q) => q.type === 'short_answer').length;
                  const isFourSection = sciCount > 0 || corrCount > 0 || saCount > 0;
                  return (
                    <div
                      key={model.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition-all ${
                        isModelChecked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                          : isLiveNow
                          ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-400 dark:border-rose-600 shadow-sm'
                          : isGuided
                          ? 'bg-teal-50/40 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800'
                          : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isModelChecked}
                              onChange={() =>
                                setSelectedModelIds((prev) =>
                                  prev.includes(model.id) ? prev.filter((id) => id !== model.id) : [...prev, model.id]
                                )
                              }
                              className="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer"
                            />
                            <span
                              className={`text-[11px] font-black ${
                                isGuided
                                  ? 'text-teal-700 dark:text-teal-400'
                                  : 'text-indigo-600 dark:text-indigo-400'
                              }`}
                            >
                      {isGuided
                        ? `استرشادي #${model.modelNumber}`
                        : model.category === 'revision'
                        ? `مراجعة #${model.modelNumber}`
                        : `نموذج #${model.modelNumber}`}
                            </span>
                          </label>
                    {isLiveNow ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-rose-600 dark:text-rose-400 animate-pulse">
                        <Radio className="w-3 h-3" />
                        مباشر الآن
                      </span>
                    ) : isPublished ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        منشور
                      </span>
                    ) : null}
                  </div>
                  <div dir="ltr" className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                    {model.title}
                  </div>
                  <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 leading-snug">
                    {isFourSection
                      ? `${model.questions.length} سؤال (${mcqCount} اخت · ${sciCount} مصط · ${corrCount} تصح · ${saCount} مقا) · ${model.durationMinutes} د`
                      : `${model.questions.length} سؤال (${mcqCount} MCQ · ${tfCount} T/F) · ${model.durationMinutes} د`}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <button
                    type="button"
                    disabled={isBroadcastBusy}
                    onClick={() => (isLiveNow ? handleStopModelBroadcast() : handleBroadcastModelNow(model))}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all ${
                      isLiveNow
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-gradient-to-l from-indigo-600 to-violet-600 hover:brightness-110 text-white'
                    }`}
                    title="بث هذا النموذج فوراً على شاشات الطلاب المتصلين في الجلسة الحالية"
                  >
                    {isBroadcastBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Radio className={`w-3.5 h-3.5 ${isLiveNow ? 'animate-pulse' : ''}`} />
                    )}
                    <span>{isBroadcastBusy ? 'جاري البث...' : isLiveNow ? 'إيقاف البث المباشر' : 'بث للجلسة الآن'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModelPreview(model, 'direct')}
                      className="flex-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10.5px] font-black text-slate-700 dark:text-slate-200 hover:border-indigo-400 flex items-center justify-center gap-1 cursor-pointer"
                      title="معاينة مباشرة"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>معاينة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openModelPreview(model, 'booklet')}
                      className="px-2 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
                      title="عرض ورقة البوكليت"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || publishingAll}
                      onClick={() => handlePublishOneModel(model)}
                      className={`flex-1 px-2 py-1.5 rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                        isPublished
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-800 hover:bg-slate-700 text-white'
                      }`}
                    >
                      {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                      <span>{isPublished ? 'تحديث' : 'نشر'}</span>
                    </button>
                    <a
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                        `السلام عليكم 🌟\nإليكم رابط اختبار المراجعة التفاعلي: "${model.title}"\nافتح الرابط واكتب كود الطالب وابدأ الحل مباشرة (يعمل حتى مع ضعف الإنترنت):\n${getPublicBaseUrl()}/?view=interactive-exam&examId=${encodeURIComponent(matchingExam?.id || detId)}\nبالتوفيق لأبطالنا!`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-[10.5px] font-black flex items-center justify-center"
                      title="مشاركة رابط الاختبار مباشرة عبر واتساب"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* DUAL PREVIEW MODAL: معاينة مباشرة vs ورقة البوكليت + عربي/EN + إخفاء/إظهار الإجابات */}
      {previewModel && (
        <div className="fixed inset-0 z-[1050] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4" dir="rtl">
          <div className="w-full max-w-5xl max-h-[90dvh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Light Crisp Header */}
            <div className="px-4 py-3 bg-indigo-50/90 dark:bg-slate-800 border-b border-indigo-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                <span dir="ltr" className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                  {previewModel.title}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Dual Mode Tabs */}
                <div className="inline-flex items-center gap-0.5 bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('direct')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                      previewTab === 'direct' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    معاينة مباشرة
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('booklet')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                      previewTab === 'booklet' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    ورقة البوكليت
                  </button>
                </div>

                {/* Instant Offline EN / عربي */}
                <div className="inline-flex items-center gap-0.5 bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <Languages className="w-3.5 h-3.5 text-indigo-600 mx-1" />
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                      previewLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('ar')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                      previewLang === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    عربي
                  </button>
                </div>

                {previewTab === 'direct' && (
                  <button
                    type="button"
                    onClick={() => setPreviewShowAnswers((v) => !v)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer border ${
                      previewShowAnswers
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                  >
                    {previewShowAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{previewShowAnswers ? 'إخفاء الإجابات' : 'إظهار الإجابات'}</span>
                  </button>
                )}

                {(() => {
                  const previewDetId =
                    previewModel.deterministicId ||
                    getDeterministicRevisionModelId(
                      activePack.gradeKey,
                      previewModel.modelNumber,
                      previewModel.category
                    );
                  const previewIsLive = Boolean(activeBroadcastExamId && activeBroadcastExamId === previewDetId);
                  return (
                    <button
                      type="button"
                      disabled={broadcastingModelId === previewModel.id}
                      onClick={() => (previewIsLive ? handleStopModelBroadcast() : handleBroadcastModelNow(previewModel))}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer shadow-xs ${
                        previewIsLive
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      }`}
                    >
                      <Radio className={`w-3.5 h-3.5 ${previewIsLive ? 'animate-pulse' : ''}`} />
                      <span>{previewIsLive ? 'إيقاف البث' : 'بث للجلسة الآن'}</span>
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => setPreviewModel(null)}
                  className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-50/70 dark:bg-slate-950/60">
              {previewTab === 'booklet' ? (
                <PrintableInteractiveExamPaper
                  title={previewModel.title}
                  gradeLabel={activePack.gradeLabel}
                  gradeKey={activePack.gradeKey}
                  defaultLanguage={previewLang}
                  language={previewLang}
                  onLanguageChange={setPreviewLang}
                  durationMinutes={previewModel.durationMinutes}
                  questions={localizedBookletQuestions}
                  studentAnswers={bookletAnswers}
                  onAnswerChange={(qId, val) => setBookletAnswers((prev) => ({ ...prev, [qId]: val }))}
                  isPreviewMode={true}
                  strict15Marks={false}
                />
              ) : (
                <div className="space-y-2.5">
                  {previewModel.questions.map((q, idx) => {
                    const isAr = previewLang === 'ar';
                    const qText = isAr && q.textAr ? q.textAr : q.text;
                    const qOpts =
                      q.type === 'true_false'
                        ? isAr
                          ? ['صح', 'خطأ']
                          : ['True', 'False']
                        : isAr && Array.isArray(q.optionsAr) && q.optionsAr.length > 0
                        ? q.optionsAr
                        : q.options;
                    const canonicalAns = q.correctAnswerEn || q.correctAnswer || '';
                    const correctIdx = q.options.findIndex((o) => o === canonicalAns);
                    const typeBadge =
                      q.type === 'mcq'
                        ? 'اختيار من متعدد'
                        : q.type === 'true_false'
                        ? 'صح وخطأ'
                        : q.type === 'scientific_term'
                        ? 'المصطلح العلمي'
                        : q.type === 'correct_underlined'
                        ? 'صوّب الكلمة التي تحتها خط'
                        : 'سؤال مقالي';
                    const displayAns = isAr
                      ? q.correctAnswerAr || (correctIdx >= 0 && q.optionsAr?.[correctIdx] ? q.optionsAr[correctIdx] : canonicalAns)
                      : String(canonicalAns).split('|')[0].trim();
                    return (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`text-[11px] font-black ${
                              q.type === 'scientific_term'
                                ? 'text-teal-700 dark:text-teal-400'
                                : q.type === 'correct_underlined'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-indigo-600 dark:text-indigo-400'
                            }`}
                          >
                            سؤال {idx + 1} · {typeBadge} · Lesson {q.lesson}
                          </span>
                          {previewShowAnswers && (
                            <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-400" dir={isAr ? 'rtl' : 'ltr'}>
                              ✓ {displayAns}
                            </span>
                          )}
                        </div>
                        <div
                          dir={isAr ? 'rtl' : 'ltr'}
                          className={`text-sm font-bold text-slate-900 dark:text-white ${isAr ? 'text-right' : 'text-left'}`}
                        >
                          {q.type === 'correct_underlined'
                            ? renderStatementWithRedUnderline(
                                qText,
                                isAr ? q.underlinedWordAr || q.underlinedWord : q.underlinedWord,
                                q.keywords
                              )
                            : qText}
                        </div>
                        {q.type === 'mcq' && (
                          <div dir={isAr ? 'rtl' : 'ltr'} className="flex flex-wrap gap-1.5 pt-0.5">
                            {qOpts.map((opt, oi) => {
                              const isCorrect = previewShowAnswers && q.options[oi] === canonicalAns;
                              return (
                                <span
                                  key={oi}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                    isCorrect
                                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {String.fromCharCode(97 + oi)}. {opt}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Backwards-compatible alias so existing imports keep working seamlessly
export const Grade6RevisionSummariesPanel = RevisionSummariesHubPanel;
