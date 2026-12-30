import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Send, Star, X, XCircle } from 'lucide-react';

export interface TargetedQuizQuestion {
  id?: string;
  type?: string;
  question?: string;
  questionText?: string;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  explanation?: string;
  explanationAr?: string;
  timeLimit?: number;
}

export interface TargetedQuizPayload {
  id: string;
  roomId?: string;
  studentCode?: string;
  studentName?: string;
  title?: string;
  message?: string;
  questions: TargetedQuizQuestion[];
  sentByHost?: boolean;
  ts?: number;
}

interface TargetedQuizModalProps {
  quiz: TargetedQuizPayload | null;
  onClose: () => void;
}

const normalizeText = (s: string) =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/\s+/g, ' ');

export const TargetedQuizModal: React.FC<TargetedQuizModalProps> = ({ quiz, onClose }) => {
  const questions = useMemo(() => (Array.isArray(quiz?.questions) ? quiz!.questions : []), [quiz]);
  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    setIndex(0);
    setSelectedIdx(null);
    setTextAnswer('');
    setSubmitted(false);
    setIsCorrect(false);
    setCorrectCount(0);
  }, [quiz?.id]);

  if (!quiz) return null;

  const current = questions[index] || null;
  const isLast = index >= questions.length - 1;
  const questionText = String(current?.question || current?.questionText || '').trim();

  const evaluateAnswer = () => {
    if (!current) return;
    let correct = false;
    if (Array.isArray(current.options) && current.options.length > 0) {
      if (selectedIdx === null) return;
      correct = selectedIdx === Number(current.correctIndex || 0);
    } else {
      const trimmed = normalizeText(textAnswer);
      if (!trimmed) return;
      const accepted = [
        ...(Array.isArray(current.acceptedAnswers) ? current.acceptedAnswers : []),
        ...(Array.isArray(current.options) && current.options[Number(current.correctIndex || 0)]
          ? [current.options[Number(current.correctIndex || 0)]]
          : [])
      ]
        .map(normalizeText)
        .filter(Boolean);
      correct = accepted.length === 0 ? trimmed.length > 0 : accepted.some((a) => trimmed === a || trimmed.includes(a));
    }
    setIsCorrect(correct);
    if (correct) setCorrectCount((c) => c + 1);
    setSubmitted(true);
  };

  const goNext = () => {
    if (isLast) {
      onClose();
      return;
    }
    setIndex((i) => i + 1);
    setSelectedIdx(null);
    setTextAnswer('');
    setSubmitted(false);
    setIsCorrect(false);
  };

  return (
    <div className="fixed inset-0 z-[255] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-300 dark:border-amber-500/40 shadow-2xl p-4 sm:p-5 space-y-3.5 text-slate-900 dark:text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black truncate">{quiz.title || 'اختبار نجاح هوت مخصص'}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold truncate">
                {quiz.message || 'أرسل لك المدرب هذا الاختبار خصيصاً لك'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الاختبار"
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 dark:bg-slate-800 text-slate-600 hover:text-rose-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span className="tabular-nums">
            السؤال {Math.min(index + 1, Math.max(1, questions.length))} من {Math.max(1, questions.length)}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-current" />
            {correctCount} إجابة صحيحة
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all"
            style={{ width: `${questions.length ? ((index + (submitted ? 1 : 0)) / questions.length) * 100 : 0}%` }}
          />
        </div>

        {!current ? (
          <div className="text-center text-sm font-bold text-slate-500 py-6">الاختبار المخصص لا يحتوي أسئلة.</div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl bg-amber-50 dark:bg-slate-950 border border-amber-200 dark:border-slate-800 p-3.5 text-sm sm:text-base font-black leading-relaxed whitespace-pre-wrap break-words">
              {questionText || 'أجب عن السؤال التالي'}
            </div>

            {Array.isArray(current.options) && current.options.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {current.options.map((opt, oi) => {
                  const isPicked = selectedIdx === oi;
                  const correctIdx = Number(current.correctIndex || 0);
                  const revealCorrect = submitted && oi === correctIdx;
                  const revealWrong = submitted && isPicked && oi !== correctIdx;
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={submitted}
                      onClick={() => setSelectedIdx(oi)}
                      className={`w-full text-right px-3.5 py-2.5 rounded-xl border-2 text-sm font-black transition-all cursor-pointer disabled:cursor-default break-words whitespace-pre-wrap ${
                        revealCorrect
                          ? 'bg-emerald-100 dark:bg-emerald-900/40 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                          : revealWrong
                          ? 'bg-rose-100 dark:bg-rose-900/40 border-rose-500 text-rose-900 dark:text-rose-100'
                          : isPicked
                          ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-500 text-amber-950 dark:text-amber-100'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                      }`}
                    >
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-black/10 text-xs font-black ml-2 shrink-0">
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type="text"
                disabled={submitted}
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                placeholder="اكتب إجابتك هنا..."
                dir="auto"
                className="w-full rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-amber-400 disabled:opacity-70"
              />
            )}

            {submitted && (
              <div
                className={`rounded-2xl p-3 border-2 text-xs sm:text-sm font-black flex items-start gap-2 ${
                  isCorrect
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-900 dark:text-emerald-100'
                    : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-900 dark:text-rose-100'
                }`}
              >
                {isCorrect ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
                <div className="space-y-1">
                  <div>{isCorrect ? 'إجابة صحيحة — أحسنت! 🌟' : 'إجابة غير صحيحة — حاول التركيز في السؤال التالي.'}</div>
                  {(current.explanationAr || current.explanation) && (
                    <div className="text-[11px] font-bold opacity-90 leading-relaxed whitespace-pre-wrap break-words">
                      {current.explanationAr || current.explanation}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black cursor-pointer"
          >
            إغلاق
          </button>
          {current && !submitted ? (
            <button
              type="button"
              onClick={evaluateAnswer}
              disabled={Array.isArray(current.options) && current.options.length > 0 ? selectedIdx === null : !textAnswer.trim()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>تأكيد الإجابة</span>
            </button>
          ) : current && submitted ? (
            <button
              type="button"
              onClick={goNext}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
            >
              {isLast ? 'إنهاء الاختبار' : 'السؤال التالي'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
