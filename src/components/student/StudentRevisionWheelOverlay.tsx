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
  Star,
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
  onSendCheer: (emoji: string, giftPoints?: 0 | 1 | 2 | 3) => void;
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
  const [cheeredThisRound, setCheeredThisRound] = useState<boolean>(false);
  const [showRescueBalloons, setShowRescueBalloons] = useState<boolean>(false);
  const [localDisplayLang, setLocalDisplayLang] = useState<'en' | 'ar' | null>(null);
  const [showHintBox, setShowHintBox] = useState<boolean>(false);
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
    setCheeredThisRound(false);
    setShowRescueBalloons(false);
    setLocalDisplayLang(null);
    setShowHintBox(false);
  }, [qId, spotlightCode]);

  // Item 2: «التشجيع» and «مكافأة الزملاء» are each locked after a single use per round
  const lockedForCheers = cheeredThisRound;
  const lockedForGifts = giftedThisRound;
  const sendCheerOnce = (emoji: string, giftPoints: 0 | 1 | 2 | 3 = 0) => {
    if (giftPoints > 0) {
      if (giftedThisRound) return;
      setGiftedThisRound(true);
    } else {
      if (cheeredThisRound) return;
      setCheeredThisRound(true);
    }
    onSendCheer(emoji, giftPoints);
  };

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

  const spotlightPointsValue = Math.max(2, Number(arenaState?.spotlightPoints || 10));
  const rescuePointsValue = Math.max(
    1,
    Number(arenaState?.rescuePoints || Math.round(spotlightPointsValue / 2))
  );
  const rescueCountdownSec = Number(arenaState?.rescueCountdownSec || 0);
  const rescueAnswerCountdownSec = Number(arenaState?.rescueAnswerCountdownSec || 0);
  const isRescueCountdown = phase === 'rescue_countdown' && rescueCountdownSec > 0;

  const canAnswerNow =
    (phase === 'question_spotlight' && isMeSpotlight) ||
    (phase === 'rescue_open' && !isMeSpotlight && !myRescueEntry);

  const handleOptionClick = (canonicalOpt: string) => {
    if (!canAnswerNow) return;
    if (phase === 'question_spotlight' && isMeSpotlight) {
      onSubmitSpotlightAnswer(canonicalOpt);
    } else if (phase === 'rescue_open' && !isMeSpotlight) {
      onSubmitPeerRescueAnswer(canonicalOpt);
    }
  };

  const isWheelPhase = phase === 'wheel_ready' || phase === 'spinning';
  const rawOptions: string[] = Array.isArray(question?.options) ? question.options : [];
  const rawOptionsAr: string[] = Array.isArray(question?.optionsAr) ? question.optionsAr : [];

  return (
    <div
      className="fixed inset-0 z-[260] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center gap-4 p-3 sm:p-5 overflow-y-auto"
      dir="rtl"
    >
      {/* RIGHT WIDE-SCREEN PROGRESS SIDEBAR (Auto-hidden on < xl) */}
      {arenaState?.groupProgress && (
        <aside className="hidden xl:flex flex-col gap-3 w-64 shrink-0 bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-700/60 rounded-3xl p-4 shadow-2xl">
          <div className="text-xs font-black text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>مستوى تقدم المجموعة</span>
          </div>
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-1">
            <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">إجمالي النقاط التراكمي للمجموعة</div>
            <div className="text-2xl font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
              {Number(arenaState.groupProgress.groupTotalPoints || 0)} ⭐
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1">
            <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">مكاسب المجموعة اليوم</div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
              +{Number(arenaState.groupProgress.todayTotalPoints || 0)} نقطة
            </div>
          </div>
          {arenaState.groupProgress.leaderName && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-black text-amber-900 dark:text-amber-200">
              🥇 المتصدر: {arenaState.groupProgress.leaderName} ({Number(arenaState.groupProgress.leaderPoints || 0)})
            </div>
          )}
        </aside>
      )}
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

      <div className="w-full max-w-3xl max-h-[97dvh] bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-500/40 rounded-2xl sm:rounded-3xl shadow-2xl overflow-y-auto overflow-x-hidden">
        {/* Crisp Compact Header Bar */}
        <div className="px-4 py-2 bg-gradient-to-l from-indigo-600 via-violet-600 to-blue-600 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isWheelPhase ? (
              <Dices className={`w-4 h-4 text-amber-300 shrink-0 ${phase === 'spinning' ? 'animate-spin' : ''}`} />
            ) : (
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <div>
              <div className="text-[11px] font-bold text-indigo-100 leading-tight">
                بث مباشر · {arenaState.lessonTitleAr || 'عجلة الأبطال'}
              </div>
              <div className="text-xs sm:text-sm font-black leading-tight">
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

          <div className="flex items-center gap-2">
            {/* Compact Shrunken Mini 3D Wheel Docked at Top During Question Phase */}
            {!isWheelPhase && wheelStudents.length > 0 && (
              <div className="relative w-9 h-9 shrink-0 select-none" title="عجلة الأبطال (مصغّرة)">
                <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow" style={{ transform: `rotate(${wheelRotation}deg)` }}>
                  <circle cx="120" cy="120" r="116" fill="#f59e0b" />
                  {wheelStudents.map((st, idx) => {
                    const slice = 360 / Math.max(1, wheelStudents.length);
                    return (
                      <path
                        key={`mini-${st.code}-${idx}`}
                        d={describeSlice(120, 120, 108, idx * slice, (idx + 1) * slice)}
                        fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                        stroke="#fff"
                        strokeWidth="2"
                      />
                    );
                  })}
                  <circle cx="120" cy="120" r="26" fill="#fff" stroke="#f59e0b" strokeWidth="5" />
                </svg>
              </div>
            )}
            <div className="px-2.5 py-0.5 rounded-lg bg-white/15 text-xs font-black text-amber-200">
              نقاطك: {myAvailablePoints} ⭐
            </div>
          </div>
        </div>

        {/* Main Body */}
        <div className="p-3 sm:p-4 space-y-2.5 bg-white dark:bg-slate-900">
          {/* PHASE 0: LIVE ANIMATED FORTUNE WHEEL ON ALL STUDENT SCREENS */}
          {isWheelPhase && (
            <div className="flex flex-col items-center justify-center py-2 space-y-3">
              <div className="relative w-64 h-64 sm:w-80 sm:h-80 select-none">
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[13px] border-l-transparent border-r-[13px] border-r-transparent border-t-[24px] border-t-amber-500 drop-shadow-md" />
                <svg
                  viewBox="0 0 240 240"
                  className="w-full h-full drop-shadow-[0_18px_28px_rgba(15,23,42,0.4)]"
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transition:
                      phase === 'spinning'
                        ? `transform ${wheelSpinDurationMs}ms cubic-bezier(0.16, 0.88, 0.22, 1)`
                        : 'transform 300ms ease-out'
                  }}
                >
                  <defs>
                    <linearGradient id="stuRimGold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fde68a" />
                      <stop offset="45%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#b45309" />
                    </linearGradient>
                    <radialGradient id="stuHub3d" cx="35%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="70%" stopColor="#e0e7ff" />
                      <stop offset="100%" stopColor="#c7d2fe" />
                    </radialGradient>
                  </defs>
                  <circle cx="120" cy="120" r="118" fill="url(#stuRimGold)" />
                  <circle cx="120" cy="120" r="110" fill="#0f172a" />
                  {wheelStudents.length === 0 ? (
                    <circle cx="120" cy="120" r="108" fill="#e2e8f0" />
                  ) : wheelStudents.length === 1 ? (
                    <>
                      <circle cx="120" cy="120" r="108" fill="#2563eb" />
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
                      const tx = 120 + 67 * Math.cos(rad);
                      const ty = 120 + 67 * Math.sin(rad);
                      const radialAngle = mid > 180 ? mid - 270 : mid - 90;
                      const pegRad = ((start - 90) * Math.PI) / 180;
                      const px = 120 + 113.5 * Math.cos(pegRad);
                      const py = 120 + 113.5 * Math.sin(pegRad);
                      const isMine = String(st.code || '').toUpperCase() === myUpper;
                      return (
                        <g key={`${st.code}-${idx}`}>
                          <path
                            d={describeSlice(120, 120, 108, start, end)}
                            fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                            stroke={isMine ? '#fde047' : 'rgba(255,255,255,0.85)'}
                            strokeWidth={isMine ? '3.5' : '1.6'}
                          />
                          <text
                            x={tx}
                            y={ty}
                            fill="#ffffff"
                            fontSize={wheelStudents.length > 12 ? '8.2' : wheelStudents.length > 8 ? '9.6' : '11.2'}
                            fontWeight="900"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,42,0.58)', strokeWidth: '2.2px' }}
                            transform={`rotate(${radialAngle}, ${tx}, ${ty})`}
                          >
                            {isMine ? `★ ${shortFirstName(st.name)}` : shortFirstName(st.name)}
                          </text>
                          <circle cx={px} cy={py} r="2.6" fill="#fef9c3" stroke="#92400e" strokeWidth="0.8" />
                        </g>
                      );
                    })
                  )}
                  <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" />
                  <circle cx="120" cy="120" r="24" fill="url(#stuHub3d)" stroke="url(#stuRimGold)" strokeWidth="4.5" />
                  <text x="120" y="125" textAnchor="middle" fill="#312e81" fontSize="11.5" fontWeight="900">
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
                  البطل المختار يجيب (+{spotlightPointsValue} نقاط) · وإن أخطأ أو انتهى الوقت ينتقل السؤال فوراً لزملائه بنصف الدرجة (+{rescuePointsValue} نقاط)!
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
                    زملاؤك يشجعونك الآن — الإجابة الصحيحة تمنحك +{spotlightPointsValue} نقاط ومكافآت من أصدقائك!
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
                    {['👏', '🔥', '🌹', '⭐'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        disabled={lockedForCheers}
                        onClick={() => sendCheerOnce(em, 0)}
                        className={`px-4 py-2.5 rounded-2xl text-2xl transition-transform ${
                          lockedForCheers
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-60 cursor-not-allowed'
                            : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer active:scale-90'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                    {lockedForCheers && (
                      <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 px-2">
                        ✓ تم إرسال تشجيعك لهذه الجولة
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* PHASE 2+: QUESTION CARD (Compact Zero-Scroll Layout) */}
          {question && !isWheelPhase && phase !== 'picked' && (
            <div className="space-y-2.5">
              {/* Spotlight Correct Celebration Banner + 👍 Like (+1) / 🌹 Rose (+2) / ⭐ Star (+3) */}
              {phase === 'spotlight_correct' && (
                <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 text-white space-y-2 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-6 h-6 text-amber-300 shrink-0" />
                      <div>
                        <div className="text-sm sm:text-base font-black">
                          {isMeSpotlight
                            ? `🏆 أحسنت يا بطل! حصلت على +${spotlightPointsValue} نقاط تلقائياً!`
                            : `🏆 أبدع زميلكم ${spotlightName} وأجاب إجابة صحيحة (+${spotlightPointsValue} نقاط)!`}
                        </div>
                        {arenaState.giftedPointsTotal > 0 && (
                          <div className="text-[11px] font-bold text-emerald-100">
                            🎁 مكافآت الإعجاب والورود والنجوم من الزملاء: +{arenaState.giftedPointsTotal} نقطة إضافية!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Classmates 👍 Like (+1), 🌹 Rose (+2) & ⭐ Star (+3) Rewards */}
                  {!isMeSpotlight && (
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-white/20">
                      <span className="text-[11px] font-bold text-emerald-100">كافئ زميلك بنقاط إضافية:</span>
                      {!giftedThisRound ? (
                        <>
                          <button
                            type="button"
                            disabled={lockedForGifts}
                            onClick={() => sendCheerOnce('👍', 1)}
                            className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer shadow-sm active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span>👍 لايك (+1)</span>
                          </button>
                          <button
                            type="button"
                            disabled={lockedForGifts}
                            onClick={() => sendCheerOnce('🌹', 2)}
                            className="px-3 py-1 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black flex items-center gap-1 cursor-pointer shadow-sm active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <span>🌹</span>
                            <span>وردة (+2)</span>
                          </button>
                          <button
                            type="button"
                            disabled={lockedForGifts}
                            onClick={() => sendCheerOnce('⭐', 3)}
                            className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 border border-amber-300/60 text-amber-200 text-xs font-black flex items-center gap-1 cursor-pointer shadow-sm active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                            <span>نجمة (+3)</span>
                          </button>
                        </>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-lg bg-white/20 text-[11px] font-black text-amber-200">
                          ✓ تم إرسال مكافأتك لزميلك بنجاح!
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Rescue Open / Countdown Banner OR Round Summary Banner */}
              {(phase === 'rescue_open' || phase === 'rescue_countdown') && (
                <div
                  className={`px-3.5 py-2.5 rounded-2xl text-white flex flex-wrap items-center justify-between gap-2 shadow-sm ${
                    isRescueCountdown
                      ? 'bg-amber-600 border-2 border-amber-300'
                      : isMeSpotlight
                      ? 'bg-slate-800 border border-slate-600'
                      : myRescueEntry
                      ? myRescueEntry.isCorrect
                        ? 'bg-emerald-600'
                        : 'bg-rose-600'
                      : 'bg-violet-600'
                  }`}
                >
                  {isRescueCountdown ? (
                    <div className="w-full flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl animate-bounce" aria-hidden="true">😢</span>
                        <div className="text-xs sm:text-sm font-black">
                          {isMeSpotlight
                            ? 'للأسف إجابة غير صحيحة (0 نقطة) — انتقل السؤال الآن لزملائك!'
                            : `أخطأ زميلك ${spotlightName} — ستُفتح الإجابات للزملاء بنصف الدرجة (+${rescuePointsValue} نقاط) بعد:`}
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-slate-950/40 border-2 border-amber-200 flex items-center justify-center text-xl font-black tabular-nums shrink-0">
                        {rescueCountdownSec}
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs sm:text-sm font-black">
                        {isMeSpotlight
                          ? `🔒 للأسف إجابة غير صحيحة (0 نقطة) — أُغلقت محاولتك وانتقل السؤال الآن لزملائك بنصف الدرجة (+${rescuePointsValue} نقاط)!`
                          : myRescueEntry
                          ? myRescueEntry.isCorrect
                            ? `🎈 برافو يا بطل! إجابة صحيحة — حصلت على نصف الدرجة (+${rescuePointsValue} ${rescuePointsValue === 1 ? 'نقطة' : 'نقاط'}) تلقائياً!`
                            : '💡 إجابة غير صحيحة (0 نقطة) — تم تسجيل محاولتك، انتظر عرض الإجابة الصحيحة.'
                          : `⚡ أخطأ زميلك ${spotlightName} — الأزرار مفتوحة لك الآن! أجب صح لتحصل على نصف الدرجة (+${rescuePointsValue} ${rescuePointsValue === 1 ? 'نقطة' : 'نقاط'}) فوراً!`}
                      </div>
                      {rescueAnswerCountdownSec > 0 && (
                        <div
                          className={`px-2.5 py-1 rounded-lg font-black text-xs tabular-nums border shrink-0 ${
                            rescueAnswerCountdownSec <= 5
                              ? 'bg-rose-500 border-rose-200 text-white animate-pulse'
                              : 'bg-slate-950/35 border-white/30 text-white'
                          }`}
                        >
                          ⏱️ {rescueAnswerCountdownSec} ث
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {phase === 'round_summary' && (() => {
                const winners = Object.values(rescueMap).filter((a: any) => a?.isCorrect);
                return (
                  <div className="px-3.5 py-2.5 rounded-2xl bg-indigo-700 text-white shadow-sm space-y-1.5">
                    <div className="text-xs sm:text-sm font-black flex items-center justify-between flex-wrap gap-2">
                      <span>
                        {winners.length > 0
                          ? `🎉 انتهى وقت الإنقاذ! فاز ${winners.length} من الزملاء بنصف الدرجة (+${rescuePointsValue} نقاط)`
                          : '⏱️ انتهى وقت الإنقاذ — إليكم الإجابة الصحيحة الآن قبل الجولة التالية!'}
                      </span>
                    </div>
                    {winners.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {winners.map((w: any) => (
                          <span
                            key={w.studentCode}
                            className="px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-[11px] font-black"
                          >
                            ⭐ {w.studentName} (+{rescuePointsValue})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Question Prompt Box with Working Bilingual Read Mode */}
              <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-black">
                      {question.type === 'mcq' ? 'اختيار من متعدد' : 'صح وخطأ'}
                    </span>

                    {phase === 'question_spotlight' && Number(arenaState?.questionCountdownSec || 0) > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-black tabular-nums border ${
                          Number(arenaState.questionCountdownSec) <= 5
                            ? 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 animate-pulse'
                            : 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        ⏱️ {arenaState.questionCountdownSec} ث
                      </span>
                    )}

                    {phase === 'rescue_open' && rescueAnswerCountdownSec > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-black tabular-nums border ${
                          rescueAnswerCountdownSec <= 5
                            ? 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 animate-pulse'
                            : 'bg-violet-100 dark:bg-violet-950/60 border-violet-300 dark:border-violet-700 text-violet-900 dark:text-violet-200'
                        }`}
                      >
                        ⚡ وقت الزملاء: {rescueAnswerCountdownSec} ث
                      </span>
                    )}

                    {question.textAr && (
                      <button
                        type="button"
                        onClick={() => setLocalDisplayLang(activeLang === 'ar' ? 'en' : 'ar')}
                        className="px-2 py-0.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3 h-3" />
                        <span>{activeLang === 'ar' ? 'بالإنجليزية' : 'بالعربية'}</span>
                      </button>
                    )}

                    {(question.hintAr || question.explanationAr) && (
                      <button
                        type="button"
                        onClick={() => setShowHintBox((v) => !v)}
                        className="px-2 py-0.5 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{showHintBox ? 'إخفاء التلميح' : 'تلميح'}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleReadAloud}
                    className={`px-2.5 py-1 rounded-lg text-white text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors ${
                      isSpeaking ? 'bg-emerald-600 animate-pulse' : 'bg-sky-600 hover:bg-sky-500'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isSpeaking ? 'جاري القراءة...' : 'استمع للسؤال'}</span>
                  </button>
                </div>

                <h3
                  dir={activeLang === 'ar' ? 'rtl' : 'ltr'}
                  className={`font-black text-slate-900 dark:text-white leading-snug whitespace-pre-wrap break-words ${
                    promptText.length > 160
                      ? 'text-sm sm:text-base'
                      : promptText.length > 85
                      ? 'text-base sm:text-lg'
                      : 'text-lg sm:text-xl'
                  } ${activeLang === 'ar' ? 'text-right' : 'text-left'}`}
                >
                  {promptText}
                </h3>

                {showHintBox && (question.hintAr || question.explanationAr) && (
                  <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs font-bold text-sky-900 dark:text-sky-200">
                    💡 {question.hintAr || (question.textAr ? `تلميح: ${question.textAr}` : 'فكّر في الكلمة المفتاحية في السؤال!')}
                  </div>
                )}
              </div>

              {/* Lock Notice for Classmates While Spotlight Answers */}
              {phase === 'question_spotlight' && !isMeSpotlight && (
                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>الإجابات مقفولة — البطل <strong>{spotlightName}</strong> فقط يختار! شجّعه:</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {['👏', '🔥', '🌹', '⭐'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        disabled={lockedForCheers}
                        onClick={() => sendCheerOnce(em, 0)}
                        className={`px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm transition-transform ${
                          lockedForCheers
                            ? 'opacity-50 cursor-not-allowed'
                            : 'hover:scale-110 cursor-pointer'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                    {lockedForCheers && (
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                        ✓ تم التشجيع
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Answer Option Buttons — Compact 2x2 Grid Fits Without Scrolling */}
              <div dir={activeLang === 'ar' ? 'rtl' : 'ltr'} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {rawOptions.map((canonicalOpt: string, idx: number) => {
                  const displayOpt =
                    activeLang === 'ar'
                      ? question.type === 'true_false'
                        ? /^true$/i.test(canonicalOpt)
                          ? 'صح'
                          : 'خطأ'
                        : rawOptionsAr[idx] || canonicalOpt
                      : canonicalOpt;

                  const isRoundRevealed = phase === 'spotlight_correct' || phase === 'round_summary';
                  const isWinnerReveal =
                    isRoundRevealed &&
                    String(canonicalOpt).trim().toLowerCase() === String(question.correctAnswer || '').trim().toLowerCase();

                  const isMyRescueSelected = Boolean(myRescueEntry) && myRescueEntry.answer === canonicalOpt;
                  const isMyRescueCorrect = isRoundRevealed && isMyRescueSelected && myRescueEntry.isCorrect;
                  const isMyRescueWrong = isRoundRevealed && isMyRescueSelected && !myRescueEntry.isCorrect;
                  const isSpotWin = isWinnerReveal && isMeSpotlight && spotlightAnswerStr === canonicalOpt;

                  let btnStyle =
                    'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-slate-700';

                  if (isWinnerReveal || isMyRescueCorrect || isSpotWin) {
                    btnStyle = 'bg-emerald-600 border-emerald-500 text-white shadow-md';
                  } else if (isMyRescueWrong) {
                    btnStyle = 'bg-rose-600 border-rose-500 text-white';
                  } else if (isMyRescueSelected) {
                    btnStyle = 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white cursor-not-allowed';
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
                      className={`relative px-3 py-2.5 sm:py-3 rounded-xl border-2 font-black text-sm sm:text-base transition-all flex items-center justify-between gap-2 ${
                        activeLang === 'ar' ? 'text-right' : 'text-left'
                      } ${canAnswerNow ? 'cursor-pointer active:scale-[0.98]' : ''} ${btnStyle}`}
                    >
                      {isMyRescueSelected && !isRoundRevealed && (
                        <span
                          className="w-2 h-2 rounded-full bg-indigo-500 dark:bg-indigo-300 shrink-0"
                          aria-label="اختيارك مسجل بسرية"
                        />
                      )}
                      <span className="flex items-start gap-1.5 min-w-0 flex-1 text-start">
                        {!canAnswerNow && !isWinnerReveal && !myRescueEntry && (
                          <Lock className="w-3.5 h-3.5 opacity-60 shrink-0 mt-0.5" />
                        )}
                        <span className="break-words whitespace-pre-wrap leading-snug min-w-0">
                          {question.type === 'mcq' ? `${String.fromCharCode(97 + idx)}. ` : ''}
                          {displayOpt}
                        </span>
                      </span>
                      {(isWinnerReveal || isMyRescueCorrect) && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {isMyRescueWrong && <XCircle className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Educational Arabic Explanation after Round Reveal */}
              {(phase === 'spotlight_correct' || phase === 'round_summary' || Boolean(myRescueEntry?.isCorrect)) && question.explanationAr && (
                <div className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>لماذا هذه الإجابة صحيحة؟ {question.explanationAr}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* LEFT WIDE-SCREEN PROGRESS SIDEBAR (Auto-hidden on < xl) */}
      {arenaState?.groupProgress && (
        <aside className="hidden xl:flex flex-col gap-3 w-64 shrink-0 bg-white dark:bg-slate-900 border-2 border-amber-200 dark:border-amber-700/60 rounded-3xl p-4 shadow-2xl">
          <div className="text-xs font-black text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>ترتيب البطل وموقفه</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">الترتيب الحالي بالمجموعة</div>
            <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
              {arenaState.groupProgress.studentRank
                ? `#${arenaState.groupProgress.studentRank} من ${arenaState.groupProgress.totalRankedStudents}`
                : 'بانتظار التقييم'}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1">
            <div className="text-[11px] font-bold text-amber-800 dark:text-amber-200">الفارق عن المركز الأول</div>
            <div className="text-xl font-black text-amber-700 dark:text-amber-300 tabular-nums">
              {Number(arenaState.groupProgress.gapToFirst || 0) === 0
                ? 'في الصدارة! 👑'
                : `${Number(arenaState.groupProgress.gapToFirst)} نقطة`}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-black text-emerald-800 dark:text-emerald-200">
            تقدم البطل اليوم: +{Number(arenaState.groupProgress.studentTodayPoints || 0)} نقطة
          </div>
        </aside>
      )}
    </div>
  );
};
