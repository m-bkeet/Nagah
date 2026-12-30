import React, { useEffect, useMemo, useState } from 'react';
import { CheckSquare, ClipboardList, Send, Square, X } from 'lucide-react';
import { KahootGamePackage, KahootQuestionItem } from '../../data/kahootCurriculumPacks';
import { computeRecommendedQuestionTime } from '../../utils/nagahHootHelpers';

export interface TargetedQuizSendPayload {
  quizTitle: string;
  questions: any[];
  message?: string;
}

interface SendTargetedQuizModalProps {
  isOpen: boolean;
  player: { id?: string; nickname?: string; traineeCode?: string } | null;
  activeGame: KahootGamePackage;
  savedQuizzes: Array<KahootGamePackage & { updatedAt?: string }>;
  isSending?: boolean;
  onClose: () => void;
  onSend: (payload: TargetedQuizSendPayload) => Promise<boolean> | boolean;
}

export const SendTargetedQuizModal: React.FC<SendTargetedQuizModalProps> = ({
  isOpen,
  player,
  activeGame,
  savedQuizzes,
  isSending = false,
  onClose,
  onSend
}) => {
  const sources = useMemo(() => {
    const list: Array<{ key: string; title: string; questions: KahootQuestionItem[] }> = [];
    if (activeGame && Array.isArray(activeGame.questions) && activeGame.questions.length > 0) {
      list.push({ key: `active::${activeGame.id || activeGame.title}`, title: `المسابقة الحالية: ${activeGame.title || 'نجاح هوت'}`, questions: activeGame.questions });
    }
    (savedQuizzes || []).forEach((sq) => {
      if (sq && Array.isArray(sq.questions) && sq.questions.length > 0) {
        list.push({ key: `saved::${sq.id}`, title: `محفوظة: ${sq.title || sq.id}`, questions: sq.questions });
      }
    });
    return list;
  }, [activeGame, savedQuizzes]);

  const [sourceKey, setSourceKey] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const first = sources[0]?.key || '';
    setSourceKey(first);
    const firstSource = sources[0];
    const initial: Record<string, boolean> = {};
    (firstSource?.questions || []).slice(0, 10).forEach((q, idx) => {
      initial[String(q.id || idx)] = true;
    });
    setSelectedIds(initial);
    setMessage('');
  }, [isOpen, sources]);

  if (!isOpen || !player) return null;

  const currentSource = sources.find((s) => s.key === sourceKey) || sources[0] || null;
  const questions = currentSource?.questions || [];
  const selectedQuestions = questions.filter((q, idx) => selectedIds[String(q.id || idx)]);

  const toggleSource = (nextKey: string) => {
    setSourceKey(nextKey);
    const src = sources.find((s) => s.key === nextKey);
    const initial: Record<string, boolean> = {};
    (src?.questions || []).slice(0, 10).forEach((q, idx) => {
      initial[String(q.id || idx)] = true;
    });
    setSelectedIds(initial);
  };

  const toggleQuestion = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectAll = () => {
    const next: Record<string, boolean> = {};
    questions.forEach((q, idx) => {
      next[String(q.id || idx)] = true;
    });
    setSelectedIds(next);
  };

  const clearAll = () => setSelectedIds({});

  const handleSend = async () => {
    if (selectedQuestions.length === 0 || isSending) return;
    const normalized = selectedQuestions.map((q) => {
      const type = q.type || 'mcq';
      const needsAutoTime = !q.timeLimitCustomized;
      const recommended = computeRecommendedQuestionTime(q as any);
      return {
        id: q.id,
        type,
        question: q.question,
        questionAr: q.questionAr,
        questionEn: q.questionEn,
        options: Array.isArray(q.options) ? q.options : [],
        optionsAr: q.optionsAr,
        optionsEn: q.optionsEn,
        correctIndex: q.correctIndex,
        acceptedAnswers: q.acceptedAnswers,
        pairs: q.pairs,
        orderItems: q.orderItems,
        wordBankWords: q.wordBankWords,
        wordBankAnswers: q.wordBankAnswers,
        timeLimit: needsAutoTime ? recommended : q.timeLimit || recommended,
        timeLimitCustomized: Boolean(q.timeLimitCustomized),
        pointsType: q.pointsType || 'normal',
        useSpeed: q.useSpeed,
        explanation: q.explanation || '',
        explanationAr: q.explanationAr,
        explanationEn: q.explanationEn,
        difficulty: q.difficulty
      };
    });
    const title = currentSource
      ? `${String(player.nickname || player.traineeCode || 'طالب').trim()} — ${currentSource.title}`
      : 'اختبار نجاح هوت مخصص';
    const ok = await onSend({
      quizTitle: title.slice(0, 110),
      questions: normalized,
      message: message.trim() || undefined
    });
    if (ok) onClose();
  };

  const studentDisplay = player.nickname || player.traineeCode || player.id || 'طالب';

  return (
    <div className="fixed inset-0 z-[240] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-300 dark:border-indigo-500/40 shadow-2xl p-4 sm:p-5 space-y-4 text-slate-900 dark:text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black truncate">إرسال اختبار مخصص للطالب: {studentDisplay}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold truncate">
                سيصل الاختبار لجهاز هذا الطالب فقط ({player.traineeCode || player.id || ''})
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 dark:bg-slate-800 text-slate-600 hover:text-rose-600 cursor-pointer shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-200">مصدر الأسئلة</label>
          {sources.length === 0 ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs font-bold text-amber-800 dark:text-amber-200">
              لا توجد أسئلة متاحة. أضف أسئلة للمسابقة الحالية أو احفظ مسابقة أولاً.
            </div>
          ) : (
            <select
              value={sourceKey}
              onChange={(e) => toggleSource(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold outline-none focus:border-indigo-400"
            >
              {sources.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.title} ({s.questions.length} سؤال)
                </option>
              ))}
            </select>
          )}
        </div>

        {questions.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                اختر الأسئلة ({selectedQuestions.length} من {questions.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={selectAll}
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[10px] font-black cursor-pointer"
                >
                  تحديد الكل
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[10px] font-black cursor-pointer"
                >
                  مسح التحديد
                </button>
              </div>
            </div>
            <div className="max-h-56 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
              {questions.map((q, idx) => {
                const id = String(q.id || idx);
                const checked = Boolean(selectedIds[id]);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleQuestion(id)}
                    className={`w-full flex items-start gap-2 p-2.5 text-right transition-colors cursor-pointer ${
                      checked ? 'bg-indigo-50 dark:bg-indigo-500/15' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-300 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold leading-relaxed line-clamp-2 whitespace-pre-wrap break-words">
                        {idx + 1}. {q.question}
                      </span>
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-bold mt-0.5">
                        {q.type || 'mcq'} · {q.timeLimitCustomized ? `${q.timeLimit}ث` : `${computeRecommendedQuestionTime(q as any)}ث (تلقائي)`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-200">رسالة اختيارية للطالب</label>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="مثال: ركّز في هذا التدريب ثم أخبرني بالنتيجة"
            className="w-full rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold outline-none focus:border-indigo-400"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={selectedQuestions.length === 0 || isSending}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            <span>{isSending ? 'جارٍ الإرسال...' : `إرسال الاختبار (${selectedQuestions.length})`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
