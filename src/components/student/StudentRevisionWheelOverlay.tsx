import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Trophy,
  Volume2,
  Heart,
  Lock,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  Gift,
  PartyPopper
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioService } from '../../services/audioService';

interface StudentRevisionWheelOverlayProps {
  arenaState: any;
  myStudentCode: string;
  myStudentName: string;
  myAvailablePoints: number;
  cheerBursts: Array<{ id: string; fromStudentName: string; emoji: string; giftPoints: number }>;
  onSendCheer: (emoji: string, giftPoints?: 0 | 1 | 2) => void;
  onSubmitSpotlightAnswer: (answer: string) => void;
  onSubmitPeerRescueAnswer: (answer: string) => void;
}

const FLOATING_BALLOONS = ['🎈', '🎉', '⭐', '🎈', '🏆', '🎈', '✨', '🎊'];

export const StudentRevisionWheelOverlay: React.FC<StudentRevisionWheelOverlayProps> = ({
  arenaState,
  myStudentCode,
  myStudentName,
  myAvailablePoints,
  cheerBursts,
  onSendCheer,
  onSubmitSpotlightAnswer,
  onSubmitPeerRescueAnswer
}) => {
  const [giftedThisRound, setGiftedThisRound] = useState<boolean>(false);
  const [showRescueBalloons, setShowRescueBalloons] = useState<boolean>(false);

  const phase: string = arenaState?.phase || 'idle';
  const spotlight = arenaState?.spotlightStudent;
  const question = arenaState?.question;
  const myUpper = String(myStudentCode || '').trim().toUpperCase();
  const isMeSpotlight = Boolean(spotlight?.studentCode && String(spotlight.studentCode).toUpperCase() === myUpper);
  const myRescueEntry = arenaState?.peerRescueAnswers?.[myUpper];

  // Reset per-question local flags & fire audio/confetti celebrations
  useEffect(() => {
    setGiftedThisRound(false);
    setShowRescueBalloons(false);
  }, [question?.questionId, spotlight?.studentCode]);

  useEffect(() => {
    if (phase === 'picked' && isMeSpotlight) {
      try {
        audioService.playCelebrationCheer();
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
      } catch {
        // ignore
      }
    } else if (phase === 'spotlight_correct') {
      try {
        audioService.playCelebrationCheer();
        if (isMeSpotlight) {
          confetti({ particleCount: 110, spread: 90, origin: { y: 0.55 } });
        }
      } catch {
        // ignore
      }
    }
  }, [phase, isMeSpotlight]);

  useEffect(() => {
    if (myRescueEntry?.isCorrect) {
      setShowRescueBalloons(true);
      try {
        audioService.playCelebrationCheer();
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.65 } });
      } catch {
        // ignore
      }
    }
  }, [myRescueEntry?.isCorrect]);

  if (!arenaState || phase === 'idle') return null;

  const handleReadAloud = () => {
    if (!question?.text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = String(question.text).replace(/[…\.]{3,}/g, ' blank ');
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = 'en-US';
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  };

  const canAnswerNow =
    (phase === 'question_spotlight' && isMeSpotlight) ||
    (phase === 'rescue_open' && !isMeSpotlight && !myRescueEntry);

  const handleOptionClick = (opt: string) => {
    if (!canAnswerNow) return;
    if (phase === 'question_spotlight' && isMeSpotlight) {
      onSubmitSpotlightAnswer(opt);
    } else if (phase === 'rescue_open' && !isMeSpotlight) {
      onSubmitPeerRescueAnswer(opt);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[260] bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      dir="rtl"
    >
      {/* Floating Balloons Celebration on Peer Rescue Success */}
      {showRescueBalloons && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-[270]">
          {FLOATING_BALLOONS.map((b, idx) => (
            <span
              key={idx}
              className="absolute text-4xl sm:text-5xl animate-bounce"
              style={{
                left: `${8 + idx * 11.5}%`,
                top: `${12 + (idx % 3) * 24}%`,
                animationDelay: `${idx * 140}ms`
              }}
            >
              {b}
            </span>
          ))}
        </div>
      )}

      {/* Incoming Cheer Burst Floating Toasts */}
      {cheerBursts.length > 0 && (
        <div className="fixed top-4 left-4 z-[275] space-y-1.5 pointer-events-none max-w-xs">
          {cheerBursts.slice(0, 4).map((c) => (
            <div
              key={c.id}
              className="px-3 py-1.5 rounded-full bg-amber-400/95 text-slate-950 text-xs font-black shadow-lg flex items-center gap-1.5 animate-in fade-in"
            >
              <span>{c.emoji}</span>
              <span>
                {c.fromStudentName}
                {c.giftPoints > 0 ? ` أهدى +${c.giftPoints} نقطة!` : ' يشجّع بقوة!'}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border-2 border-indigo-500/40 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="px-5 py-3.5 bg-gradient-to-l from-indigo-700 via-violet-700 to-blue-700 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs font-bold text-indigo-200">
                مسابقة المراجعة النهائية · {arenaState.lessonTitleAr || 'عجلة الأبطال'}
              </div>
              <div className="text-sm sm:text-base font-black">
                {isMeSpotlight
                  ? `🌟 أنت البطل المختار الآن يا ${myStudentName}!`
                  : `🌟 البطل المختار: ${spotlight?.studentName || 'طالب'}`}
              </div>
            </div>
          </div>

          <div className="text-xs font-black text-amber-200">
            نقاطك الحالية: {myAvailablePoints} ⭐
          </div>
        </div>

        {/* Main Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* PHASE 1: PICKED CELEBRATION */}
          {phase === 'picked' && (
            <div className="text-center py-6 space-y-4">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-500 mx-auto">
                <PartyPopper className="w-10 h-10" />
              </div>
              {isMeSpotlight ? (
                <>
                  <h2 className="text-2xl sm:text-3xl font-black text-indigo-700 dark:text-amber-300">
                    🎉 تم اختيارك يا بطل! استعد للسؤال 🎉
                  </h2>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    زملاؤك يصفقون لك الآن — الإجابة الصحيحة تمنحك +10 نقاط وهدايا من أصدقائك!
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    🎉 العجلة اختارت زميلك {spotlight?.studentName}!
                  </h2>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    أرسل له تحية وتشجيعاً الآن قبل ظهور السؤال!
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    {['👏', '🔥', '❤️', '⭐'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => onSendCheer(em, 0)}
                        className="px-4 py-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-2xl cursor-pointer active:scale-90 transition-transform"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* PHASE 2+: QUESTION CARD (SPOTLIGHT / CORRECT / RESCUE COUNTDOWN / RESCUE OPEN) */}
          {question && phase !== 'picked' && (
            <div className="space-y-4">
              {/* Rescue Countdown Banner */}
              {phase === 'rescue_countdown' && (
                <div className="p-4 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 flex flex-wrap items-center justify-between gap-3 shadow-md">
                  <div className="space-y-0.5">
                    {isMeSpotlight ? (
                      <>
                        <div className="text-base sm:text-lg font-black">
                          😊 لا تقلق يا بطل! كلنا نتعلم من أخطائنا
                        </div>
                        <div className="text-xs font-bold">
                          أصحابك يستعدون الآن لمساعدتك في فهم الإجابة الصحيحة 💪
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-base sm:text-lg font-black">
                          🚀 استعدوا يا أبطال عشان تفهّموا زميلكم {spotlight?.studentName}!
                        </div>
                        <div className="text-xs font-bold">
                          اقرأ السؤال وفكّر في الإجابة — ستُفتح الأزرار فور انتهاء العداد (+5 نقاط إنقاذ!)
                        </div>
                      </>
                    )}
                  </div>
                  <div className="px-4 py-2 rounded-2xl bg-slate-950 text-amber-300 text-2xl font-black tabular-nums flex items-center gap-1.5">
                    <Clock className="w-6 h-6" />
                    <span>{arenaState.rescueCountdownSec ?? 5}</span>
                  </div>
                </div>
              )}

              {/* Spotlight Correct Celebration Banner */}
              {phase === 'spotlight_correct' && (
                <div className="p-4 rounded-2xl bg-emerald-600 text-white space-y-3 shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-7 h-7 text-amber-300 shrink-0" />
                      <div>
                        <div className="text-base sm:text-lg font-black">
                          {isMeSpotlight
                            ? '🏆 أحسنت يا بطل! إجابة رائعة (+10 نقاط)!'
                            : `🏆 أبدع زميلكم ${spotlight?.studentName} وأجاب إجابة صحيحة!`}
                        </div>
                        {arenaState.giftedPointsTotal > 0 && (
                          <div className="text-xs font-bold text-emerald-100">
                            🎁 هدايا الأصدقاء حتى الآن: +{arenaState.giftedPointsTotal} نقطة إضافية!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Classmates Cheer & Gift +1 / +2 Points from own bank */}
                  {!isMeSpotlight && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/20">
                      <span className="text-xs font-bold text-emerald-100">هنّئ زميلك:</span>
                      <button
                        type="button"
                        onClick={() => onSendCheer('👏', 0)}
                        className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black cursor-pointer"
                      >
                        👏 تصفيق
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendCheer('❤️', 0)}
                        className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black cursor-pointer"
                      >
                        ❤️ أحسنت
                      </button>
                      {!giftedThisRound && myAvailablePoints >= 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setGiftedThisRound(true);
                            onSendCheer('🎁', 1);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>إهداء +1 نقطة من رصيدك</span>
                        </button>
                      )}
                      {!giftedThisRound && myAvailablePoints >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            setGiftedThisRound(true);
                            onSendCheer('🌟', 2);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>إهداء +2 نقطة</span>
                        </button>
                      )}
                      {giftedThisRound && (
                        <span className="text-xs font-black text-amber-200">✓ تم إرسال هديتك لزميلك!</span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Rescue Open Active Banner */}
              {phase === 'rescue_open' && (
                <div className="p-3.5 rounded-2xl bg-violet-600 text-white flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-black">
                    {isMeSpotlight
                      ? '💪 أصحابك يجيبون الآن لمساعدتك — شاهد الإجابة الصحيحة وتعلمها!'
                      : myRescueEntry
                      ? myRescueEntry.isCorrect
                        ? '🎈 برافو يا بطل! أنقذت زميلك وحصلت على +5 نقاط!'
                        : '💡 محاولة رائعة! شاهد الشرح بالأسفل لتتعلمها.'
                      : '⚡ الأزرار مفتوحة الآن! اختر الإجابة الصحيحة بسرعة لمساعدة زميلك (+5 نقاط)!'}
                  </div>
                </div>
              )}

              {/* Question Prompt Box with TTS + Offline Hover Translation */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-black">
                      {question.type === 'mcq' ? 'اختيار من متعدد' : 'صح وخطأ'}
                    </span>
                    {question.textAr && (
                      <span
                        tabIndex={0}
                        className="group/str relative px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-black cursor-help inline-flex items-center gap-1"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>ترجمة فورية</span>
                        <span className="pointer-events-none opacity-0 group-hover/str:opacity-100 group-focus/str:opacity-100 transition-opacity absolute top-full right-0 mt-1.5 z-50 w-72 sm:w-96 p-3 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-2xl border border-amber-400/50">
                          {question.textAr}
                        </span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleReadAloud}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>استمع للسؤال</span>
                  </button>
                </div>

                <h3 dir="ltr" className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-relaxed">
                  {question.text}
                </h3>
              </div>

              {/* Lock Notice for Classmates While Spotlight Answers */}
              {phase === 'question_spotlight' && !isMeSpotlight && (
                <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>الأزرار مقفولة الآن — صديقك <strong>{spotlight?.studentName}</strong> يجيب! فكّر وشجّعه:</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {['👏', '🔥', '❤️'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => onSendCheer(em, 0)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:scale-110 transition-transform cursor-pointer text-base"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Answer Option Buttons */}
              <div dir="ltr" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(question.options || []).map((opt: string, idx: number) => {
                  const isRevealPhase =
                    phase === 'spotlight_correct' || Boolean(myRescueEntry);
                  const isCorrectOpt =
                    String(opt).trim().toLowerCase() === String(question.correctAnswer || '').trim().toLowerCase();
                  const isMyChosen = myRescueEntry?.answer === opt || (isMeSpotlight && arenaState.spotlightAnswer === opt);

                  let btnStyle =
                    'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-slate-700';
                  if (isRevealPhase && isCorrectOpt) {
                    btnStyle = 'bg-emerald-600 border-emerald-500 text-white shadow-lg';
                  } else if (isRevealPhase && isMyChosen && !isCorrectOpt) {
                    btnStyle = 'bg-rose-600 border-rose-500 text-white';
                  } else if (!canAnswerNow) {
                    btnStyle =
                      'bg-slate-100/80 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 opacity-75 cursor-not-allowed';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canAnswerNow}
                      onClick={() => handleOptionClick(opt)}
                      className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left font-black text-sm sm:text-base transition-all flex items-center justify-between gap-2 ${
                        canAnswerNow ? 'cursor-pointer active:scale-[0.98]' : ''
                      } ${btnStyle}`}
                    >
                      <span>
                        {question.type === 'mcq' ? `${String.fromCharCode(97 + idx)}. ` : ''}
                        {opt}
                      </span>
                      {isRevealPhase && isCorrectOpt && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                      {isRevealPhase && isMyChosen && !isCorrectOpt && <XCircle className="w-5 h-5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Educational Arabic Explanation after Answer */}
              {(phase === 'spotlight_correct' || Boolean(myRescueEntry)) && question.explanationAr && (
                <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs sm:text-sm font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>لماذا هذه الإجابة صحيحة؟ {question.explanationAr}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
