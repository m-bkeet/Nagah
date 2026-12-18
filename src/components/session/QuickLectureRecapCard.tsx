import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Sparkles,
  Send,
  Copy,
  Check,
  CheckCircle2,
  X,
  MessageCircle,
  Link as LinkIcon,
  Save,
  Layers
} from 'lucide-react';
import { Course, Group } from '../../types';
import {
  getOfficialLessonsForGrade,
  OfficialCurriculumLesson
} from '../../domain/curriculumRegistry';
import { getPublicBaseUrl } from '../../utils/urlHelper';

interface QuickLectureRecapCardProps {
  isOpen: boolean;
  onClose: () => void;
  effectiveGroup: Group | null;
  activeCourse?: Course | null;
  trainerId?: string;
  trainerName?: string;
  branchId?: string;
  authHeaders: Record<string, string>;
  onPublished?: (recap: any) => void;
  onGroupLinkSaved?: (groupId: string, link: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

const TOOL_CHIPS = [
  'إحضار فلاشة USB',
  'إحضار كشكول الحصة',
  'إحضار قلم أحمر وأزرق',
  'تطبيق عملي بالمعمل',
  'مراجعة الأسئلة بالمنصة'
];

export const QuickLectureRecapCard: React.FC<QuickLectureRecapCardProps> = ({
  isOpen,
  onClose,
  effectiveGroup,
  activeCourse,
  trainerId,
  trainerName,
  branchId,
  authHeaders,
  onPublished,
  onGroupLinkSaved,
  onShowToast
}) => {
  const inferredTrack = useMemo<'languages' | 'arabic'>(() => {
    const raw = `${effectiveGroup?.track || ''} ${effectiveGroup?.name || ''} ${activeCourse?.name || ''} ${trainerName || ''}`.toLowerCase();
    if (/عربي|arabic|إيمان|ايمان/i.test(raw)) return 'arabic';
    return 'languages';
  }, [effectiveGroup?.track, effectiveGroup?.name, activeCourse?.name, trainerName]);

  const [track, setTrack] = useState<'languages' | 'arabic'>(inferredTrack);
  useEffect(() => {
    setTrack(inferredTrack);
  }, [inferredTrack, effectiveGroup?.id]);

  const gradeQuery = useMemo(
    () => `${effectiveGroup?.grade || ''} ${effectiveGroup?.name || ''} ${activeCourse?.grade || ''} ${activeCourse?.name || ''}`,
    [effectiveGroup?.grade, effectiveGroup?.name, activeCourse?.grade, activeCourse?.name]
  );

  const lessons = useMemo<OfficialCurriculumLesson[]>(
    () => getOfficialLessonsForGrade(gradeQuery, 'all'),
    [gradeQuery]
  );

  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>([]);
  const [coveredText, setCoveredText] = useState<string>('');
  const [homeworkText, setHomeworkText] = useState<string>('');
  const [pagesNote, setPagesNote] = useState<string>('');
  const [nextPrepText, setNextPrepText] = useState<string>('');
  const [closingLine, setClosingLine] = useState<string>(
    'أبطال النجاح بالتوفيق والتميز الدائم! 🌟'
  );
  const [formattedMessage, setFormattedMessage] = useState<string>('');
  const [whatsappLinkInput, setWhatsappLinkInput] = useState<string>(effectiveGroup?.whatsappGroupLink || '');
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [publishedOk, setPublishedOk] = useState(false);

  useEffect(() => {
    setWhatsappLinkInput(effectiveGroup?.whatsappGroupLink || '');
    setPublishedOk(false);
  }, [effectiveGroup?.id, effectiveGroup?.whatsappGroupLink]);

  useEffect(() => {
    if (lessons.length > 0 && selectedLessonIds.length === 0) {
      setSelectedLessonIds([lessons[0].id]);
    }
  }, [lessons]);

  const selectedLessons = useMemo(
    () => lessons.filter((l) => selectedLessonIds.includes(l.id)),
    [lessons, selectedLessonIds]
  );

  const toggleLesson = (id: string) => {
    setSelectedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const trackMentorLabel =
    track === 'languages'
      ? 'مسار اللغات (د. محمد رمضان)'
      : 'المسار العربي (د. إيمان)';

  const handleAutoFormat = () => {
    const lessonTitles = selectedLessons.map((l) =>
      track === 'languages' ? `${l.titleAr} (${l.titleEn})` : l.titleAr
    );
    const autoCovered =
      coveredText.trim() ||
      (lessonTitles.length > 0
        ? lessonTitles.join(' + ')
        : 'مراجعة وتطبيق عملي على دروس المنهج');

    const defaultHwFromLessons = selectedLessons
      .flatMap((l) => l.defaultHomework || [])
      .slice(0, 3);
    const hwLines = [
      ...(homeworkText.trim() ? [homeworkText.trim()] : defaultHwFromLessons),
      ...(pagesNote.trim() ? [`حل التدريبات: ${pagesNote.trim()}`] : [])
    ];

    const defaultPrepFromLessons = selectedLessons
      .flatMap((l) => l.nextPrep || [])
      .slice(0, 2);
    const prepLines = nextPrepText.trim()
      ? nextPrepText.split(/\n|،|,/).map((s) => s.trim()).filter(Boolean)
      : defaultPrepFromLessons.length > 0
      ? defaultPrepFromLessons
      : ['إحضار كشكول الحصة والأدوات المحددة'];

    const dateLabel = new Date().toLocaleDateString('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });
    const portalUrl = `${getPublicBaseUrl()}/?portal=student`;

    const msg = [
      `🏛️ *مركز النجاح للتدريب والتكنولوجيا*`,
      `📚 *ملخص المحاضرة والواجب* — ${effectiveGroup?.name || 'المجموعة التدريبية'}`,
      `🧭 ${trackMentorLabel} | 📅 ${dateLabel}`,
      `━━━━━━━━━━━━━━━━━━`,
      `✅ *ما تم شرحه اليوم:*`,
      lessonTitles.length > 0
        ? lessonTitles.map((t, i) => `${i + 1}. ${t}`).join('\n') +
          (coveredText.trim() ? `\n📝 ${coveredText.trim()}` : '')
        : `• ${autoCovered}`,
      ``,
      `✍️ *الواجب والتكليف المطلوب:*`,
      ...(hwLines.length > 0 ? hwLines.map((t, i) => `• ${t}`) : ['• مراجعة ما تم شرحه بالحصّة وتطبيق المعمل']),
      ``,
      `🎒 *تجهيز المرة القادمة والأدوات:*`,
      ...prepLines.map((p) => `📌 ${p}`),
      ``,
      `🔗 *لرفع الواجب ومتابعة النقاط:* ${portalUrl}`,
      closingLine.trim()
    ]
      .filter(Boolean)
      .join('\n');

    setCoveredText(coveredText.trim() || autoCovered);
    if (!homeworkText.trim() && defaultHwFromLessons.length > 0) {
      setHomeworkText(defaultHwFromLessons.join(' — '));
    }
    if (!nextPrepText.trim() && defaultPrepFromLessons.length > 0) {
      setNextPrepText(defaultPrepFromLessons.join('، '));
    }
    setFormattedMessage(msg);
    onShowToast('✨ تم تنميق وتنسيق رسالة المحاضرة والواجب بنجاح!', 'success');
  };

  const effectivePreviewText = useMemo(() => {
    if (formattedMessage.trim()) return formattedMessage;
    const lessonTitle = selectedLessons.map((l) => l.titleAr).join(' + ') || 'ملخص الحصة';
    return [
      `🏛️ *مركز النجاح* — ${effectiveGroup?.name || 'المجموعة'} (${trackMentorLabel})`,
      `✅ *تم شرح:* ${coveredText.trim() || lessonTitle}`,
      `✍️ *الواجب:* ${homeworkText.trim() || 'حسب المطلوب بالمنصة'}${pagesNote.trim() ? ` (${pagesNote.trim()})` : ''}`,
      `🎒 *المرة القادمة:* ${nextPrepText.trim() || 'إحضار الكشكول والأدوات'}`,
      closingLine.trim()
    ].join('\n');
  }, [formattedMessage, selectedLessons, effectiveGroup?.name, trackMentorLabel, coveredText, homeworkText, pagesNote, nextPrepText, closingLine]);

  const handleSaveWhatsappGroupLink = async () => {
    if (!effectiveGroup?.id || !whatsappLinkInput.trim()) return;
    setIsSavingLink(true);
    try {
      const res = await fetch(`/api/groups/${effectiveGroup.id}`, {
        method: 'PUT',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsappGroupLink: whatsappLinkInput.trim() })
      });
      if (res.ok) {
        onGroupLinkSaved?.(effectiveGroup.id, whatsappLinkInput.trim());
        onShowToast('تم ربط وحفظ لينك جروب الواتساب بالمجموعة ✅', 'success');
      } else {
        onShowToast('تعذر حفظ رابط الجروب', 'error');
      }
    } catch {
      onShowToast('تعذر الاتصال بالخادم لحفظ الرابط', 'error');
    } finally {
      setIsSavingLink(false);
    }
  };

  const handlePublishToPortals = async () => {
    const recapTitle =
      selectedLessons.length > 0
        ? selectedLessons.map((l) => l.titleAr).join(' + ')
        : coveredText.trim().slice(0, 60) || `ملخص محاضرة ${effectiveGroup?.name || 'اليوم'}`;

    const summaryPoints = [
      ...selectedLessons.map((l) =>
        track === 'languages' ? `${l.titleAr} (${l.titleEn})` : l.titleAr
      ),
      ...(coveredText.trim()
        ? coveredText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : [])
    ];

    const taskPoints = [
      ...(homeworkText.trim()
        ? homeworkText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : ['مراجعة الدرس وحل تدريبات الكتاب']),
      ...(pagesNote.trim() ? [`صفحات وتطبيق: ${pagesNote.trim()}`] : [])
    ];

    const prepPoints = nextPrepText.trim()
      ? nextPrepText
          .split(/\n|،|,/)
          .map((s) => s.trim())
          .filter(Boolean)
      : ['إحضار الكشكول والأدوات المطلوبة'];

    setIsPublishing(true);
    try {
      const payload = {
        title: `${recapTitle} (${track === 'languages' ? 'لغات' : 'عربي'})`,
        gradeLevel: effectiveGroup?.grade || activeCourse?.grade || effectiveGroup?.name || '',
        subject: activeCourse?.name || 'تكنولوجيا المعلومات والاتصالات ICT',
        courseId: effectiveGroup?.courseId || activeCourse?.id || '',
        courseName: activeCourse?.name || '',
        groupId: effectiveGroup?.id || '',
        groupName: effectiveGroup?.name || '',
        branchId: effectiveGroup?.branchId || branchId || '',
        trainerId: trainerId || effectiveGroup?.trainerId || '',
        trainerName: trainerName || (track === 'languages' ? 'د. محمد رمضان' : 'د. إيمان'),
        lectureDate: new Date().toISOString(),
        selectedLessonId: selectedLessons[0]?.id,
        selectedLessonTitle: selectedLessons.map((l) => l.titleAr).join(' + '),
        coveredElements: selectedLessons.map((l) => l.titleAr),
        recapSummary: {
          points: Array.from(new Set(summaryPoints)),
          detailedNotes: `${trackMentorLabel}${coveredText.trim() ? ` — ${coveredText.trim()}` : ''}`
        },
        homeworkTasks: {
          tasks: taskPoints,
          bonusChallenge: '🌟 بونص: رفع صورة الحل أو التطبيق العملي على بوابة المتدرب قبل الحصة القادمة',
          allowMultiPageUpload: true
        },
        nextLecturePrep: {
          prepPoints,
          teaserNotes: prepPoints.join(' • ')
        },
        closingMessage: closingLine.trim(),
        isPublished: true
      };

      const res = await fetch('/api/lecture-recaps', {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setPublishedOk(true);
        try {
          await navigator.clipboard.writeText(effectivePreviewText);
        } catch {}
        onPublished?.(data.recap);
        onShowToast('✅ تم نشر الملخص والواجب لبوابات الطلاب وأولياء الأمور ونسخ الرسالة للواتساب!', 'success');
      } else {
        onShowToast(data?.error || 'تعذر نشر الملخص', 'error');
      }
    } catch {
      onShowToast('تعذر الاتصال بالخادم لنشر الملخص', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(effectivePreviewText);
      setCopiedMsg(true);
      onShowToast('تم نسخ رسالة الملخص للحافظة 📋', 'success');
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      onShowToast('تعذر النسخ التلقائي', 'error');
    }
  };

  if (!isOpen) return null;

  const cleanGroupWaLink = (whatsappLinkInput || effectiveGroup?.whatsappGroupLink || '').trim();
  const whatsappSendHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(effectivePreviewText)}`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 rounded-2xl p-4 shadow-sm space-y-3.5 animate-fadeIn">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                تقرير وإنهاء المحاضرة السريع
              </h3>
              {effectiveGroup && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 truncate">
                  {effectiveGroup.name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Track Switch */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setTrack('languages')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                track === 'languages'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              لغات (د. محمد)
            </button>
            <button
              type="button"
              onClick={() => setTrack('arabic')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                track === 'arabic'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              عربي (د. إيمان)
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="إغلاق لوحة التلخيص"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Lessons Multi-Select Row */}
      {lessons.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              اختر الدروس المشروحة اليوم (يمكن تحديد أكثر من درس للمراجعة):
            </span>
            <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">
              {selectedLessons.length} محدد
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {lessons.map((lesson) => {
              const active = selectedLessonIds.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => toggleLesson(lesson.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {lesson.titleAr}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 Compact Inputs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
            ما تم شرحه وملاحظات الحصة:
          </label>
          <textarea
            rows={2}
            value={coveredText}
            onChange={(e) => setCoveredText(e.target.value)}
            placeholder="مثال: شرح الدرس الأول والتطبيق عملي على المعمل..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
            الواجب والتكليف + رقم الصفحة:
          </label>
          <textarea
            rows={2}
            value={homeworkText}
            onChange={(e) => setHomeworkText(e.target.value)}
            placeholder="مثال: حل تدريبات الدرس بالكشكول..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
          />
          <input
            type="text"
            value={pagesNote}
            onChange={(e) => setPagesNote(e.target.value)}
            placeholder="صفحة الكتاب / المذكرة (مثال: ص 14 - 16)"
            className="mt-1 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
            المطلوب للمرة القادمة والأدوات:
          </label>
          <textarea
            rows={2}
            value={nextPrepText}
            onChange={(e) => setNextPrepText(e.target.value)}
            placeholder="مثال: إحضار فلاشة + قلم أحمر + كشكول..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
          />
          <div className="flex flex-wrap gap-1 mt-1">
            {TOOL_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  setNextPrepText((prev) =>
                    prev.includes(chip) ? prev : prev.trim() ? `${prev.trim()}، ${chip}` : chip
                  )
                }
                className="px-1.5 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700/40 text-[10px] font-bold cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-Format Preview + WhatsApp Group Link */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        <div className="lg:col-span-8 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black text-slate-700 dark:text-slate-300">
              معاينة الرسالة المنسقة (قابلة للتعديل):
            </span>
            <button
              type="button"
              onClick={handleAutoFormat}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Sparkles className="w-3 h-3" />
              <span>تنميق وتنسيق تلقائي</span>
            </button>
          </div>
          <textarea
            rows={4}
            value={formattedMessage || effectivePreviewText}
            onChange={(e) => setFormattedMessage(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-[11px] leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="lg:col-span-4 flex flex-col justify-between gap-2 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl p-2.5">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
              <LinkIcon className="w-3 h-3" />
              <span>لينك جروب الواتساب المربوط بالمجموعة:</span>
            </label>
            <div className="flex gap-1">
              <input
                type="url"
                value={whatsappLinkInput}
                onChange={(e) => setWhatsappLinkInput(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="flex-1 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2 py-1 text-[10px] font-mono text-slate-800 dark:text-slate-200 focus:outline-none"
                dir="ltr"
              />
              {effectiveGroup?.id && whatsappLinkInput.trim() && whatsappLinkInput.trim() !== (effectiveGroup.whatsappGroupLink || '') && (
                <button
                  type="button"
                  onClick={handleSaveWhatsappGroupLink}
                  disabled={isSavingLink}
                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  title="حفظ رابط الجروب في إعدادات المجموعة"
                >
                  <Save className="w-3 h-3" />
                  <span>حفظ</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handlePublishToPortals}
              disabled={isPublishing}
              className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
            >
              {publishedOk ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Send className="w-3.5 h-3.5" />}
              <span>{isPublishing ? 'جاري النشر...' : publishedOk ? 'تم النشر للبوابات ✅' : 'نشر للبوابات ونسخ الرسالة'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMsg ? 'نُسخت' : 'نسخ'}</span>
              </button>

              {cleanGroupWaLink ? (
                <a
                  href={cleanGroupWaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    navigator.clipboard?.writeText(effectivePreviewText).catch(() => {});
                    onShowToast('تم نسخ الرسالة — الصقها مباشرة في جروب الواتساب المفتوح! 📲', 'info');
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1 shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>فتح جروب الواتساب واللصق</span>
                </a>
              ) : (
                <a
                  href={whatsappSendHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1 shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>إرسال عبر واتساب</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
