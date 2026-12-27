import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Trophy,
  Volume2,
  Lock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ThumbsUp,
  Heart,
  PartyPopper,
  Dices
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioService } from '../../services/audioService';
import { speakRevisionQuestion, stopRevisionSpeech } from '../../utils/revisionSpeech';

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

const WHEEL_COLORS = [
  '#2563eb', '#e11d48', '#059669', '#d97706', '#7c3aed', '#0891b2',
  '#ea580c', '#db2777', '#4f46e5', '#16a34a', '#ca8a04', '#0284c7'
];

function describeSlice(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function shortFirstName(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'طالب';
  return parts.length >= 2 && `${parts[0]} ${parts[1]}`.length <= 13
    ? `${parts[0]} ${parts[1]}`
    : parts[0].slice(0, 12);
}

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
  const [localDisplayLang, setLocalDisplayLang] = useState<'en' | 'ar' | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const lastAutoReadKeyRef = useRef<string>('');
  const lastReadPulseRef = useRef<number>(0);

  const phase: string = arenaState?.phase || arenaState?.stage || 'idle';
  const spotlight = arenaState?.spotlightStudent;
  const spotlightCode = String(spotlight?.studentCode || spotlight?.code || '').trim().toUpperCase();
  const spotlightName = String(spotlight?.studentName || spotlight?.name || 'طالب');
  const question = arenaState?.question;
  const qId = String(question?.id || question?.questionId || '');
  const myUpper = String(myStudentCode || '').trim().toUpperCase();
  const isMeSpotlight = Boolean(spotlightCode && spotlightCode === myUpper);

  const activeLang: 'en' | 'ar' =
    localDisplayLang || (arenaState?.displayLang === 'ar' ? 'ar' : 'en');

  const rescueMap: Record<string, any> = arenaState?.peerRescueAnswers || {};
  const myRescueEntry = rescueMap[myUpper];
  const wheelStudents: Array<{ code: string; name: string }> = Array.isArray(arenaState?.wheelStudents)
    ? arenaState.wheelStudents
    : [];
  const wheelRotation = Number(arenaState?.wheelRotation || 0);
  const wheelSpinDurationMs = Number(arenaState?.wheelSpinDurationMs || 3200);

  const spotlightAnswerStr =
    typeof arenaState?.spotlightAnswer === 'string'
      ? arenaState.spotlightAnswer
      : arenaState?.spotlightAnswer?.answer || '';

  const promptText = question
    ? activeLang === 'ar' && question.textAr
      ? String(question.textAr)
      : String(question.text || question.textAr || '')
    : '';

  // Reset per-question local flags when round/question changes
  useEffect(() => {
    setGiftedThisRound(false);
    setShowRescueBalloons(false);
    setLocalDisplayLang(null);
  }, [qId, spotlightCode]);

  useEffect(() => {
    return () => {
      stopRevisionSpeech();
    };
  }, []);

  // Auto-read when trainer enables autoRead mode OR triggers a live read pulse
  useEffect(() => {
    if (!question || !promptText) return;
    const pulseAt = Number(arenaState?.readPulseAt || 0);
    const shouldAutoOnNewQ =
      Boolean(arenaState?.autoRead) &&
      phase === 'question_spotlight' &&
      Boolean(qId) &&
      lastAutoReadKeyRef.current !== qId;
    const hasFreshTrainerPulse = pulseAt > 0 && pulseAt !== lastReadPulseRef.current;

    if (shouldAutoOnNewQ || hasFreshTrainerPulse) {
      if (qId) lastAutoReadKeyRef.current = qId;
      if (pulseAt > 0) lastReadPulseRef.current = pulseAt;
      speakRevisionQuestion(promptText, activeLang, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false)
      }).catch(() => setIsSpeaking(false));
    }
  }, [question, promptText, arenaState?.autoRead, arenaState?.readPulseAt, phase, qId, activeLang]);

  useEffect(() => {
    if (phase === 'spinning') {
      try {
        audioService.playWheelTick?.();
      } catch {}
    } else if (phase === 'picked' && isMeSpotlight) {
      try {
        audioService.playCelebrationCheer();
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
      } catch {}
    } else if (phase === 'spotlight_correct') {
      try {
        audioService.playCelebrationCheer();
        if (isMeSpotlight) {
          confetti({ particleCount: 110, spread: 90, origin: { y: 0.55 } });
        }
      } catch {}
    }
  }, [phase, isMeSpotlight]);

  useEffect(() => {
    if (myRescueEntry?.isCorrect) {
      setShowRescueBalloons(true);
      try {
        audioService.playCelebrationCheer();
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.65 } });
      } catch {}
    }
  }, [myRescueEntry?.isCorrect]);

  if (!arenaState || phase === 'idle') return null;

  const handleReadAloud = async () => {
    if (!promptText) return;
    await speakRevisionQuestion(promptText, activeLang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false)
    });
  };

  const canAnswerNow =
    (phase === 'question_spotlight' && isMeSpotlight) ||
    ((phase === 'rescue_open' || phase === 'rescue_countdown') && !isMeSpotlight && !myRescueEntry);

  const handleOptionClick = (canonicalOpt: string) => {
    if (!canAnswerNow) return;
    if (phase === 'question_spotlight' && isMeSpotlight) {
      onSubmitSpotlightAnswer(canonicalOpt);
    } else if ((phase === 'rescue_open' || phase === 'rescue_countdown') && !isMeSpotlight) {
      onSubmitPeerRescueAnswer(canonicalOpt);
    }
  };

  const isWheelPhase = phase === 'wheel_ready' || phase === 'spinning';
  const rawOptions: string[] = Array.isArray(question?.options) ? question.options : [];
  const rawOptionsAr: string[] = Array.isArray(question?.optionsAr) ? question.optionsAr : [];

  return (
    <div
      className="fixed inset-0 z-[260] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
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
              className="px-3 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black shadow-lg flex items-center gap-1.5 animate-in fade-in"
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

      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-500/40 rounded-3xl shadow-2xl overflow-hidden">
        {/* Crisp Header Bar */}
        <div className="px-5 py-3.5 bg-gradient-to-l from-indigo-600 via-violet-600 to-blue-600 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {isWheelPhase ? (
              <Dices className={`w-5 h-5 text-amber-300 shrink-0 ${phase === 'spinning' ? 'animate-spin' : ''}`} />
            ) : (
              <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            )}
            <div>
              <div className="text-xs font-bold text-indigo-100">
                بث مباشر · {arenaState.lessonTitleAr || 'عجلة الأبطال'}
              </div>
              <div className="text-sm sm:text-base font-black">
                {phase === 'wheel_ready'
                  ? '🎡 عجلة الحظ المباشرة — استعدوا يا أبطال!'
                  : phase === 'spinning'
                  ? '⚡ العجلة تدور الآن... من سيكون البطل القادم؟'
                  : isMeSpotlight
                  ? `🌟 أنت البطل المختار الآن يا ${myStudentName}!`
                  : `🌟 البطل المختار: ${spotlightName}`}
              </div>
            </div>
          </div>

          <div className="px-3 py-1 rounded-xl bg-white/15 text-xs font-black text-amber-200">
            نقاطك: {myAvailablePoints} ⭐
          </div>
        </div>

        {/* Main Body */}
        <div className="p-5 sm:p-6 space-y-5 bg-white dark:bg-slate-900">
          {/* PHASE 0: LIVE ANIMATED FORTUNE WHEEL ON ALL STUDENT SCREENS */}
          {isWheelPhase && (
            <div className="flex flex-col items-center justify-center py-3 space-y-4">
              <div className="relative w-64 h-64 sm:w-80 sm:h-80 select-none">
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[13px] border-l-transparent border-r-[13px] border-r-transparent border-t-[24px] border-t-amber-500 drop-shadow-md" />
                <svg
                  viewBox="0 0 240 240"
                  className="w-full h-full drop-shadow-xl"
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transition:
                      phase === 'spinning'
                        ? `transform ${wheelSpinDurationMs}ms cubic-bezier(0.16, 0.88, 0.22, 1)`
                        : 'transform 300ms ease-out'
                  }}
                >
                  {wheelStudents.length === 0 ? (
                    <circle cx="120" cy="120" r="112" fill="#e2e8f0" />
                  ) : wheelStudents.length === 1 ? (
                    <>
                      <circle cx="120" cy="120" r="112" fill="#2563eb" />
                      <text x="120" y="124" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900">
                        {shortFirstName(wheelStudents[0].name)}
                      </text>
                    </>
                  ) : (
                    wheelStudents.map((st, idx) => {
                      const slice = 360 / wheelStudents.length;
                      const start = idx * slice;
                      const end = start + slice;
                      const mid = start + slice / 2;
                      const rad = ((mid - 90) * Math.PI) / 180;
                      const tx = 120 + 70 * Math.cos(rad);
                      const ty = 120 + 70 * Math.sin(rad);
                      const isMine = String(st.code || '').toUpperCase() === myUpper;
                      return (
                        <g key={`${st.code}-${idx}`}>
                          <path
                            d={describeSlice(120, 120, 112, start, end)}
                            fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                            stroke={isMine ? '#fde047' : '#ffffff'}
                            strokeWidth={isMine ? '3.5' : '2'}
                          />
                          <text
                            x={tx}
                            y={ty}
                            fill="#ffffff"
                            fontSize={wheelStudents.length > 10 ? '9' : '11.5'}
                            fontWeight="900"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${mid}, ${tx}, ${ty})`}
                          >
                            {isMine ? `★ ${shortFirstName(st.name)}` : shortFirstName(st.name)}
                          </text>
                        </g>
                      );
                    })
                  )}
                  <circle cx="120" cy="120" r="24" fill="#ffffff" stroke="#f59e0b" strokeWidth="4" />
                  <text x="120" y="125" textAnchor="middle" fill="#4f46e5" fontSize="11" fontWeight="900">
                    {phase === 'spinning' ? '🎯' : 'GO'}
                  </text>
                </svg>
              </div>

              <div className="text-center space-y-1">
                <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {phase === 'spinning'
                    ? '🔥 استعدوا! العجلة تختار بطل السؤال الآن...'
                    : `عجلة الأبطال جاهزة (${wheelStudents.length} طالب مشارك)`}
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                  شاهد العجلة مباشرة — البطل المختار يجيب (+10 نقاط) والزملاء يمكنهم التشجيع والإنقاذ (+5 نقاط)!
                </p>
              </div>
            </div>
          )}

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
                    زملاؤك يشجعونك الآن — الإجابة الصحيحة تمنحك +10 نقاط ومكافآت من أصدقائك!
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    🎉 العجلة اختارت زميلك {spotlightName}!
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

          {/* PHASE 2+: QUESTION CARD */}
          {question && !isWheelPhase && phase !== 'picked' && (
            <div className="space-y-4">
              {/* Spotlight Correct Celebration Banner + 👍 Like (+1) / ❤️ Heart (+2) */}
              {phase === 'spotlight_correct' && (
                <div className="p-4 rounded-2xl bg-emerald-600 text-white space-y-3 shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-7 h-7 text-amber-300 shrink-0" />
                      <div>
                        <div className="text-base sm:text-lg font-black">
                          {isMeSpotlight
                            ? '🏆 أحسنت يا بطل! حصلت على +10 نقاط تلقائياً!'
                            : `🏆 أبدع زميلكم ${spotlightName} وأجاب إجابة صحيحة (+10 نقاط)!`}
                        </div>
                        {arenaState.giftedPointsTotal > 0 && (
                          <div className="text-xs font-bold text-emerald-100">
                            🎁 مكافآت الإعجاب والقلوب من الزملاء: +{arenaState.giftedPointsTotal} نقطة إضافية!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Classmates 👍 Like (+1) & ❤️ Heart (+2) Rewards */}
                  {!isMeSpotlight && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/20">
                      <span className="text-xs font-bold text-emerald-100">كافئ زميلك بنقاط إضافية:</span>
                      {!giftedThisRound ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setGiftedThisRound(true);
                              onSendCheer('👍', 1);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 transition-transform"
                          >
                            <ThumbsUp className="w-4 h-4" />
                            <span>👍 لايك (+1 نقطة)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGiftedThisRound(true);
                              onSendCheer('❤️', 2);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 transition-transform"
                          >
                            <Heart className="w-4 h-4 fill-white" />
                            <span>❤️ قلب (+2 نقطة)</span>
                          </button>
                        </>
                      ) : (
                        <span className="px-3 py-1 rounded-xl bg-white/20 text-xs font-black text-amber-200">
                          ✓ تم إرسال مكافأتك لزميلك بنجاح!
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Rescue Open Active Banner */}
              {(phase === 'rescue_open' || phase === 'rescue_countdown') && (
                <div
                  className={`p-4 rounded-2xl text-white flex flex-wrap items-center justify-between gap-2 shadow-md ${
                    isMeSpotlight
                      ? 'bg-slate-800 border border-slate-600'
                      : myRescueEntry
                      ? myRescueEntry.isCorrect
                        ? 'bg-emerald-600'
                        : 'bg-rose-600'
                      : 'bg-violet-600'
                  }`}
                >
                  <div className="text-sm sm:text-base font-black">
                    {isMeSpotlight
                      ? '🔒 أُغلقت محاولتك على هذا السؤال — أصدقاؤك يحاولون الآن دون كشف اختيارك، وسنكمل السؤال التالي معاً!'
                      : myRescueEntry
                      ? myRescueEntry.isCorrect
                        ? '🎈 برافو يا بطل! إجابة صحيحة — حصلت على +5 نقاط تلقائياً!'
                        : '💡 إجابة غير صحيحة — تم تسجيل محاولتك، انتظر عرض المدرب للشرح.'
                      : `⚡ أخطأ زميلك ${spotlightName} — الأزرار مفتوحة الآن! اختر الإجابة الصحيحة لتحصل على +5 نقاط فوراً!`}
                  </div>
                </div>
              )}

              {/* Question Prompt Box with Working Bilingual Read Mode */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-black">
                      {question.type === 'mcq' ? 'اختيار من متعدد' : 'صح وخطأ'}
                    </span>

                    {question.textAr && (
                      <button
                        type="button"
                        onClick={() => setLocalDisplayLang(activeLang === 'ar' ? 'en' : 'ar')}
                        className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{activeLang === 'ar' ? 'عرض بالإنجليزية' : 'عرض بالعربية'}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleReadAloud}
                    className={`px-3 py-1.5 rounded-xl text-white text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isSpeaking ? 'bg-emerald-600 animate-pulse' : 'bg-sky-600 hover:bg-sky-500'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{isSpeaking ? 'جاري القراءة...' : 'استمع للسؤال'}</span>
                  </button>
                </div>

                <h3
                  dir={activeLang === 'ar' ? 'rtl' : 'ltr'}
                  className={`text-base sm:text-xl font-black text-slate-900 dark:text-white leading-relaxed ${
                    activeLang === 'ar' ? 'text-right' : 'text-left'
                  }`}
                >
                  {promptText}
                </h3>
              </div>

              {/* Lock Notice for Classmates While Spotlight Answers */}
              {phase === 'question_spotlight' && !isMeSpotlight && (
                <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>الإجابات مقفولة الآن — البطل <strong>{spotlightName}</strong> فقط يختار! فكّر في الإجابة وشجّعه:</span>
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

              {/* Answer Option Buttons — NEVER leaks spotlight choice on wrong answer / True-False */}
              <div dir={activeLang === 'ar' ? 'rtl' : 'ltr'} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {rawOptions.map((canonicalOpt: string, idx: number) => {
                  const displayOpt =
                    activeLang === 'ar'
                      ? question.type === 'true_false'
                        ? /^true$/i.test(canonicalOpt)
                          ? 'صح'
                          : 'خطأ'
                        : rawOptionsAr[idx] || canonicalOpt
                      : canonicalOpt;

                  const isWinnerReveal =
                    phase === 'spotlight_correct' &&
                    String(canonicalOpt).trim().toLowerCase() === String(question.correctAnswer || '').trim().toLowerCase();

                  const isMyRescueCorrect =
                    Boolean(myRescueEntry) && myRescueEntry.answer === canonicalOpt && myRescueEntry.isCorrect;
                  const isMyRescueWrong =
                    Boolean(myRescueEntry) && myRescueEntry.answer === canonicalOpt && !myRescueEntry.isCorrect;
                  const isSpotWin = isWinnerReveal && isMeSpotlight && spotlightAnswerStr === canonicalOpt;

                  let btnStyle =
                    'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-slate-700';

                  if (isWinnerReveal || isMyRescueCorrect || isSpotWin) {
                    btnStyle = 'bg-emerald-600 border-emerald-500 text-white shadow-lg';
                  } else if (isMyRescueWrong) {
                    btnStyle = 'bg-rose-600 border-rose-500 text-white';
                  } else if (!canAnswerNow) {
                    btnStyle =
                      'bg-slate-100/80 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 opacity-80 cursor-not-allowed';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canAnswerNow}
                      onClick={() => handleOptionClick(canonicalOpt)}
                      className={`p-3.5 sm:p-4 rounded-2xl border-2 font-black text-sm sm:text-base transition-all flex items-center justify-between gap-2 ${
                        activeLang === 'ar' ? 'text-right' : 'text-left'
                      } ${canAnswerNow ? 'cursor-pointer active:scale-[0.98]' : ''} ${btnStyle}`}
                    >
                      <span className="flex items-center gap-1.5">
                        {!canAnswerNow && !isWinnerReveal && !myRescueEntry && (
                          <Lock className="w-3.5 h-3.5 opacity-60 shrink-0" />
                        )}
                        <span>
                          {question.type === 'mcq' ? `${String.fromCharCode(97 + idx)}. ` : ''}
                          {displayOpt}
                        </span>
                      </span>
                      {(isWinnerReveal || isMyRescueCorrect) && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                      {isMyRescueWrong && <XCircle className="w-5 h-5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Educational Arabic Explanation after Round Success */}
              {(phase === 'spotlight_correct' || Boolean(myRescueEntry?.isCorrect)) && question.explanationAr && (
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
