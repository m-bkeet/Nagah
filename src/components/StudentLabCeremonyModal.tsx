import React, { useEffect, useRef, useState } from 'react';
import {
  Trophy,
  Crown,
  Star,
  Sparkles,
  X,
  Share2,
  Award,
  Flame,
  Eye,
  HeartHandshake
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioService } from '../services/audioService';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';

export interface CeremonyBroadcastData {
  step: number;
  top3: Array<{
    id?: string;
    fullName: string;
    studentCode?: string;
    code?: string;
    photoUrl?: string;
    periodPoints?: number;
    totalPoints?: number;
    groupName?: string;
  }>;
  sessionName?: string;
  isStarting?: boolean;
  isFinished?: boolean;
  isCleared?: boolean;
  timestamp?: number;
}

interface StudentLabCeremonyModalProps {
  ceremony: CeremonyBroadcastData;
  currentStudentCode?: string;
  currentStudentName?: string;
  onClose: () => void;
}

function normalizeArabicName(name?: string): string {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[Ø£Ø¥Ø¢]/g, 'Ø§')
    .replace(/Ø©/g, 'Ù‡')
    .replace(/Ù‰/g, 'ÙŠ')
    .toLowerCase();
}

export const StudentLabCeremonyModal: React.FC<StudentLabCeremonyModalProps> = ({
  ceremony,
  currentStudentCode,
  currentStudentName,
  onClose
}) => {
  const lastPlayedKeyRef = useRef<string>('');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [showFullPodiumOverride, setShowFullPodiumOverride] = useState(false);
  const [applauseCount, setApplauseCount] = useState(0);
  const [autoCloseLeft, setAutoCloseLeft] = useState<number | null>(null);

  const top3 = Array.isArray(ceremony.top3) ? ceremony.top3 : [];
  const champion = top3[0] || null;
  const second = top3[1] || null;
  const third = top3[2] || null;
  const currentStep = Number(ceremony.step ?? 3);

  // Match student generously by code, id, or normalized Arabic name
  const matchStudent = (entry: CeremonyBroadcastData['top3'][number] | null): boolean => {
    if (!entry) return false;
    const myCode = String(currentStudentCode || '').trim().toLowerCase();
    const myName = normalizeArabicName(currentStudentName);
    const eCode = String(entry.studentCode || entry.code || '').trim().toLowerCase();
    const eId = String(entry.id || '').trim().toLowerCase();
    const eName = normalizeArabicName(entry.fullName);

    if (myCode && (myCode === eCode || myCode === eId)) return true;
    if (myName && eName && myName.length >= 4 && myName === eName) return true;
    return false;
  };

  // Detect rank (1, 2, or 3)
  let detectedRank: 1 | 2 | 3 | null = null;
  if (matchStudent(champion)) detectedRank = 1;
  else if (matchStudent(second)) detectedRank = 2;
  else if (matchStudent(third)) detectedRank = 3;

  // Respect live progressive step reveals!
  // step 1 => only 3rd revealed, step 2 => 3rd & 2nd revealed, step >= 3 => all 3 revealed
  const isRankRevealed = (rank: 1 | 2 | 3): boolean => {
    if (currentStep <= 0) return false;
    if (rank === 3) return currentStep >= 1;
    if (rank === 2) return currentStep >= 2;
    return currentStep >= 3;
  };

  const myRevealedRank: 1 | 2 | 3 | null =
    detectedRank && isRankRevealed(detectedRank) ? detectedRank : null;

  const myWinnerEntry =
    myRevealedRank === 1 ? champion : myRevealedRank === 2 ? second : myRevealedRank === 3 ? third : null;

  // Reset full-podium peek when trainer advances to reveal this student's rank
  useEffect(() => {
    if (myRevealedRank) {
      setShowFullPodiumOverride(false);
    }
  }, [myRevealedRank]);

  // Auto-close after 10 seconds once podium reveal finishes (plus Escape key anytime)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const shouldAutoClose = currentStep >= 3 || Boolean(ceremony.isFinished);
    if (!shouldAutoClose) {
      setAutoCloseLeft(null);
      return;
    }
    setAutoCloseLeft(10);
    const interval = window.setInterval(() => {
      setAutoCloseLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          onCloseRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [currentStep, ceremony.isFinished, ceremony.timestamp, applauseCount]);

  // Trigger rank-specific audio & confetti celebration whenever step or rank changes
  useEffect(() => {
    const playKey = `${ceremony.timestamp || 0}-${currentStep}-${myRevealedRank || 'audience'}`;
    if (lastPlayedKeyRef.current === playKey) return;
    lastPlayedKeyRef.current = playKey;

    try {
      if (myRevealedRank === 1) {
        audioService.playWinnerFanfare?.();
        audioService.playCelebrationCheer?.();
      } else if (myRevealedRank === 2) {
        audioService.playCelebrationCheer?.();
      } else if (myRevealedRank === 3) {
        audioService.playStarSuccess?.();
        audioService.playClapping?.(2.5);
      } else if (currentStep >= 3) {
        audioService.playClapping?.(2.5);
      }
    } catch {}

    try {
      const palette =
        myRevealedRank === 1
          ? ['#fbbf24', '#f59e0b', '#fef08a', '#ffffff', '#ea580c']
          : myRevealedRank === 2
          ? ['#38bdf8', '#e2e8f0', '#60a5fa', '#cbd5e1', '#818cf8']
          : myRevealedRank === 3
          ? ['#fb923c', '#d97706', '#fdba74', '#fcd34d', '#f97316']
          : ['#f59e0b', '#10b981', '#6366f1', '#ec4899', '#38bdf8'];

      const duration = myRevealedRank === 1 ? 4200 : myRevealedRank ? 3200 : 2200;
      const end = Date.now() + duration;
      const particleCount = myRevealedRank === 1 ? 6 : 4;

      (function frame() {
        confetti({
          particleCount,
          angle: 60,
          spread: myRevealedRank === 1 ? 72 : 55,
          origin: { x: 0, y: 0.7 },
          colors: palette,
          zIndex: 300
        });
        confetti({
          particleCount,
          angle: 120,
          spread: myRevealedRank === 1 ? 72 : 55,
          origin: { x: 1, y: 0.7 },
          colors: palette,
          zIndex: 300
        });
        if (myRevealedRank === 1 && Math.random() < 0.25) {
          confetti({
            particleCount: 10,
            spread: 90,
            origin: { x: Math.random() * 0.6 + 0.2, y: 0.25 },
            colors: palette,
            zIndex: 300
          });
        }
        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      })();
    } catch {}
  }, [ceremony.timestamp, currentStep, myRevealedRank]);

  const handleClapForHeroes = () => {
    setApplauseCount((c) => c + 1);
    try {
      audioService.playClapping?.(1.5);
    } catch {}
    try {
      confetti({
        particleCount: 35,
        spread: 75,
        origin: { y: 0.75 },
        colors: ['#fbbf24', '#38bdf8', '#10b981', '#f472b6'],
        zIndex: 300
      });
    } catch {}
  };

  const handleShareWhatsApp = () => {
    const champName = champion?.fullName || 'Ø£Ø­Ø¯ Ø§Ù„Ø£Ø¨Ø·Ø§Ù„';
    const champPts = champion?.periodPoints ?? champion?.totalPoints ?? 0;
    const personalLine = myRevealedRank
      ? `ðŸŽ‰ Ø¨Ø­Ù…Ø¯ Ø§Ù„Ù„Ù‡ Ø­ØµÙ„Øª Ø§Ù„ÙŠÙˆÙ… Ø¹Ù„Ù‰ ${
          myRevealedRank === 1
            ? 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø£ÙˆÙ„ ÙˆØ§Ù„ØªØ§Ø¬ Ø§Ù„Ø°Ù‡Ø¨ÙŠ ðŸ‘‘ðŸ¥‡'
            : myRevealedRank === 2
            ? 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù†ÙŠ ÙˆØ§Ù„ÙˆØ³Ø§Ù… Ø§Ù„ÙØ¶ÙŠ ðŸ¥ˆâœ¨'
            : 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù„Ø« ÙˆØ§Ù„ÙˆØ³Ø§Ù… Ø§Ù„Ø¨Ø±ÙˆÙ†Ø²ÙŠ ðŸ¥‰ðŸ”¥'
        }!\n\n`
      : '';

    const msg =
      `ðŸ† Ø­ÙÙ„ ØªØªÙˆÙŠØ¬ Ù†Ø¬ÙˆÙ… Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª ðŸŒŸ\n\n` +
      personalLine +
      `ðŸ¥‡ Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø£ÙˆÙ„: ${champName} (${champPts} Ù†Ù‚Ø·Ø© â­ï¸)\n` +
      (second ? `ðŸ¥ˆ Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù†ÙŠ: ${second.fullName} (${second.periodPoints ?? second.totalPoints ?? 0} Ù†Ù‚Ø·Ø©)\n` : '') +
      (third ? `ðŸ¥‰ Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù„Ø«: ${third.fullName} (${third.periodPoints ?? third.totalPoints ?? 0} Ù†Ù‚Ø·Ø©)\n` : '') +
      `\nðŸ”— Ù…Ù†ØµØ© Ø§Ù„Ù†Ø¬Ø§Ø­: https://ngah.Cloud.app`;

    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // =========================================================================
  // PERSONALIZED FULL-SCREEN CELEBRATION FOR EACH OF THE TOP 3 WINNERS
  // =========================================================================
  if (myRevealedRank && myWinnerEntry && !showFullPodiumOverride) {
    const pointsVal = myWinnerEntry.periodPoints ?? myWinnerEntry.totalPoints ?? 0;

    const theme =
      myRevealedRank === 1
        ? {
            bg: 'bg-gradient-to-br from-amber-950 via-yellow-900 to-orange-950',
            glow1: 'bg-amber-400/35',
            glow2: 'bg-yellow-300/25',
            border: 'border-amber-300',
            ring: 'ring-amber-400/60',
            badgeBg: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950',
            badgeText: 'ðŸ‘‘ Ø¨Ø·Ù„ Ø§Ù„Ø¬Ù„Ø³Ø© ÙˆØµØ§Ø­Ø¨ Ø§Ù„ØªØ§Ø¬ Ø§Ù„Ø°Ù‡Ø¨ÙŠ ðŸ‘‘',
            rankTitle: 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø£ÙˆÙ„',
            headline: `Ø£Ù„Ù Ù…Ø¨Ø±ÙˆÙƒ ÙŠØ§ Ø¨Ø·Ù„ ÙŠØ§ ${myWinnerEntry.fullName}!`,
            subtext: 'Ø£Ù†Øª Ù†Ø¬Ù… Ø§Ù„Ù‚Ù…Ø© Ø§Ù„ÙŠÙˆÙ… ÙˆØªØ³ØªØ­Ù‚ Ø§Ù„ØªØ§Ø¬ Ø§Ù„Ø°Ù‡Ø¨ÙŠ Ø¨ÙƒÙ„ Ø¬Ø¯Ø§Ø±Ø© ÙˆØ§Ø³ØªØ­Ù‚Ø§Ù‚! ÙˆØ§ØµÙ„ ØªØ£Ù„Ù‚Ùƒ ÙŠØ§ Ø£Ø³Ø·ÙˆØ±Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ ðŸŒŸ',
            medalEmoji: 'ðŸ¥‡',
            pointsBg: 'bg-amber-400 text-slate-950 shadow-[0_0_30px_rgba(251,191,36,0.65)]',
            btnPrimary: 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950',
            accentText: 'text-amber-200'
          }
        : myRevealedRank === 2
        ? {
            bg: 'bg-gradient-to-br from-slate-950 via-sky-950 to-indigo-950',
            glow1: 'bg-sky-400/30',
            glow2: 'bg-slate-200/20',
            border: 'border-sky-300',
            ring: 'ring-sky-300/60',
            badgeBg: 'bg-gradient-to-r from-slate-100 via-sky-200 to-slate-200 text-slate-950',
            badgeText: 'ðŸ¥ˆ ÙØ§Ø±Ø³ Ø§Ù„ØªÙ…ÙŠØ² ÙˆØ§Ù„ÙˆØ³Ø§Ù… Ø§Ù„ÙØ¶ÙŠ âœ¨',
            rankTitle: 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù†ÙŠ',
            headline: `Ù…Ø¨Ø±ÙˆÙƒ Ø§Ù„ØªÙ…ÙŠØ² ÙŠØ§ Ø¨Ø·Ù„ ÙŠØ§ ${myWinnerEntry.fullName}!`,
            subtext: 'Ø£Ø¯Ø§Ø¡ Ø§Ø³ØªØ«Ù†Ø§Ø¦ÙŠ ÙˆÙ…Ù†Ø§ÙØ³Ø© Ø¨Ø·ÙˆÙ„ÙŠØ© Ø¹Ù„Ù‰ Ø§Ù„Ù‚Ù…Ø©! Ø®Ø·ÙˆØ© ÙˆØ§Ø­Ø¯Ø© ÙÙ‚Ø· ØªÙØµÙ„Ùƒ Ø¹Ù† Ø§Ù„ØªØ§Ø¬ Ø§Ù„Ø°Ù‡Ø¨ÙŠ Ø§Ù„Ù…Ø±Ø© Ø§Ù„Ù‚Ø§Ø¯Ù…Ø© ðŸš€',
            medalEmoji: 'ðŸ¥ˆ',
            pointsBg: 'bg-sky-300 text-slate-950 shadow-[0_0_28px_rgba(125,211,252,0.55)]',
            btnPrimary: 'bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-white',
            accentText: 'text-sky-200'
          }
        : {
            bg: 'bg-gradient-to-br from-stone-950 via-orange-950 to-amber-950',
            glow1: 'bg-orange-400/30',
            glow2: 'bg-amber-500/25',
            border: 'border-orange-300',
            ring: 'ring-orange-400/60',
            badgeBg: 'bg-gradient-to-r from-orange-300 via-amber-400 to-orange-400 text-slate-950',
            badgeText: 'ðŸ¥‰ Ù†Ø¬Ù… Ø§Ù„Ø¥ØµØ±Ø§Ø± ÙˆØ§Ù„ÙˆØ³Ø§Ù… Ø§Ù„Ø¨Ø±ÙˆÙ†Ø²ÙŠ ðŸ”¥',
            rankTitle: 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù„Ø«',
            headline: `Ø£Ø­Ø³Ù†Øª ÙŠØ§ Ù†Ø¬Ù… ÙŠØ§ ${myWinnerEntry.fullName}!`,
            subtext: 'ØµØ¹ÙˆØ¯ Ù…Ø³ØªØ­Ù‚ Ø¥Ù„Ù‰ Ù…Ù†ØµØ© Ø§Ù„Ø£Ø¨Ø·Ø§Ù„! Ø§Ø¬ØªÙ‡Ø§Ø¯Ùƒ ÙˆØªÙØ§Ø¹Ù„Ùƒ ÙŠØ´Ù‡Ø¯ Ù„Ùƒ â€” Ø§Ù„Ù‚Ø§Ø¯Ù… Ø£Ø¬Ù…Ù„ ÙˆØ£Ù‚ÙˆÙ‰ Ø¨Ø¥Ø°Ù† Ø§Ù„Ù„Ù‡ ðŸ’ª',
            medalEmoji: 'ðŸ¥‰',
            pointsBg: 'bg-orange-400 text-slate-950 shadow-[0_0_28px_rgba(251,146,60,0.55)]',
            btnPrimary: 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white',
            accentText: 'text-orange-200'
          };

    return (
      <div
        data-no-autofit="true"
        className={`fixed inset-0 z-[260] h-[100dvh] w-[100vw] ${theme.bg} text-white flex flex-col items-center justify-start sm:justify-center p-3 sm:p-5 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y animate-fadeIn`}
        dir="rtl"
      >
        {/* Ambient radiant lights */}
        <div className={`fixed -top-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none animate-pulse ${theme.glow1}`} />
        <div className={`fixed -bottom-24 -left-24 w-80 h-80 rounded-full blur-3xl pointer-events-none animate-pulse ${theme.glow2}`} />

        {/* Subtle twinkling stars */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          {[
            'top-[12%] left-[12%]',
            'top-[18%] right-[16%]',
            'top-[42%] left-[6%]',
            'top-[55%] right-[8%]',
            'bottom-[20%] left-[18%]',
            'bottom-[15%] right-[22%]'
          ].map((pos, idx) => (
            <Sparkles
              key={idx}
              className={`absolute ${pos} w-5 h-5 sm:w-7 sm:h-7 ${theme.accentText} opacity-60 animate-bounce`}
              style={{ animationDelay: `${idx * 0.25}s`, animationDuration: `${2.2 + (idx % 3) * 0.6}s` }}
            />
          ))}
        </div>

        <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-20 flex items-center gap-2">
          {autoCloseLeft !== null && autoCloseLeft > 0 && (
            <span className="px-2.5 py-1.5 rounded-xl bg-black/50 backdrop-blur-md text-xs font-bold text-amber-200 tabular-nums">
              Ø¥ØºÙ„Ø§Ù‚ Ø®Ù„Ø§Ù„ {autoCloseLeft}Ø«
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Ø¥ØºÙ„Ø§Ù‚"
            className="p-2 sm:p-2.5 rounded-xl bg-white/15 hover:bg-rose-500 backdrop-blur-md text-white cursor-pointer transition-colors border border-white/25"
            title="Ø¥ØºÙ„Ø§Ù‚"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative z-10 w-full max-w-3xl text-center flex flex-col items-center justify-center gap-3 sm:gap-4 my-auto py-8 sm:py-4">
          {/* Top Personalized Rank Ribbon */}
          <div className={`inline-flex items-center gap-2 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-black shadow-xl ${theme.badgeBg}`}>
            {myRevealedRank === 1 ? (
              <Crown className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce" />
            ) : myRevealedRank === 2 ? (
              <Award className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
            ) : (
              <Flame className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
            )}
            <span>{theme.badgeText}</span>
          </div>

          {/* Giant Halo Avatar */}
          <div className="flex justify-center pt-5 sm:pt-7">
            <div className="relative">
              {myRevealedRank === 1 && (
                <div className="absolute -top-9 sm:-top-11 left-1/2 -translate-x-1/2 z-20">
                  <Crown className="w-10 h-10 sm:w-12 sm:h-12 text-amber-300 fill-amber-400 drop-shadow-[0_0_16px_rgba(251,191,36,0.9)] animate-bounce" />
                </div>
              )}
              <div
                className={`w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 ${theme.border} ring-6 sm:ring-8 ${theme.ring} overflow-hidden bg-slate-900/60 shadow-2xl`}
              >
                <img
                  src={getResolvedTraineePhoto(myWinnerEntry.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={myWinnerEntry.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 text-3xl sm:text-5xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
                {theme.medalEmoji}
              </span>
            </div>
          </div>

          {/* Main Victory Text */}
          <div className="space-y-1.5 pt-2">
            <div className={`text-xs sm:text-base font-black tracking-wide ${theme.accentText}`}>
              {ceremony.sessionName || 'Ø­ÙÙ„ ØªØªÙˆÙŠØ¬ Ø£Ø¨Ø·Ø§Ù„ Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­'} â€¢ {theme.rankTitle}
            </div>
            <h1 className="text-xl sm:text-3xl lg:text-4xl font-black leading-snug drop-shadow-lg">
              {theme.headline}
            </h1>
            <p className="text-xs sm:text-sm lg:text-base text-white/90 font-bold max-w-lg mx-auto leading-relaxed">
              {theme.subtext}
            </p>
          </div>

          {/* Points & Trophy Pill */}
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-2xl text-base sm:text-xl font-black ${theme.pointsBg}`}>
              <Star className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
              <span>{pointsVal} Ù†Ù‚Ø·Ø©</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-xs sm:text-sm font-bold">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>{myWinnerEntry.studentCode || myWinnerEntry.code || currentStudentCode || ''}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span>Ø´Ø§Ø±Ùƒ ÙØ±Ø­ØªÙƒ Ø¹Ù„Ù‰ ÙˆØ§ØªØ³Ø§Ø¨</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFullPodiumOverride(true)}
              className={`px-4 py-2.5 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all ${theme.btnPrimary}`}
            >
              <Eye className="w-4 h-4" />
              <span>Ø¹Ø±Ø¶ Ù…Ù†ØµØ© Ø§Ù„Ø£ÙˆØ§Ø¦Ù„ Ø§Ù„Ø«Ù„Ø§Ø«Ø©</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm cursor-pointer transition-colors"
            >
              Ø¥ØºÙ„Ø§Ù‚
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUDIENCE VIEW: LIVE TOP 3 PODIUM SHOWCASE (OR PEEK VIEW FOR WINNERS)
  // =========================================================================
  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[260] h-[100dvh] w-[100vw] flex items-stretch justify-stretch p-0 bg-slate-950/92 animate-fadeIn overflow-hidden"
      dir="rtl"
    >
      {/* Floating ambient celebration lights */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -bottom-10 left-[10%] w-16 h-20 rounded-full bg-rose-500/25 animate-bounce blur-[2px]" />
        <div className="absolute -bottom-10 left-[30%] w-18 h-22 rounded-full bg-amber-500/25 animate-bounce blur-[2px]" style={{ animationDelay: '0.3s' }} />
        <div className="absolute -bottom-10 right-[25%] w-20 h-24 rounded-full bg-emerald-500/25 animate-bounce blur-[2px]" style={{ animationDelay: '0.5s' }} />
        <div className="absolute -bottom-10 right-[10%] w-14 h-18 rounded-full bg-sky-500/25 animate-bounce blur-[2px]" style={{ animationDelay: '0.2s' }} />
      </div>

      <div className="relative w-full h-full max-w-none bg-gradient-to-b from-slate-900 via-indigo-950/95 to-slate-950 border-0 rounded-none shadow-[0_24px_80px_rgba(245,158,11,0.3)] p-3 sm:p-5 lg:p-6 text-white flex flex-col justify-between gap-2 sm:gap-3 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y">
        <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
          {autoCloseLeft !== null && autoCloseLeft > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-black/50 text-[11px] font-bold text-amber-200 tabular-nums">
              Ø¥ØºÙ„Ø§Ù‚ Ø®Ù„Ø§Ù„ {autoCloseLeft}Ø«
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Ø¥ØºÙ„Ø§Ù‚"
            className="p-2 rounded-xl bg-white/15 hover:bg-rose-500 text-white transition-all cursor-pointer border border-white/25"
            title="Ø¥ØºÙ„Ø§Ù‚"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Header */}
        <div className="shrink-0 text-center space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] sm:text-xs font-black">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
            <span>Ø¨Ø« Ù…Ø¨Ø§Ø´Ø± â€¢ Ù…Ù†ØµØ© ØªØªÙˆÙŠØ¬ Ø£Ø¨Ø·Ø§Ù„ Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
          </div>
          <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-white truncate px-8">
            {ceremony.sessionName || 'ØªØªÙˆÙŠØ¬ Ø£Ø¨Ø·Ø§Ù„ ÙˆÙ†Ø¬ÙˆÙ… Ø§Ù„ÙŠÙˆÙ… ðŸŒŸ'}
          </h2>
          {currentStudentName && !myRevealedRank && (
            <p className="text-[11px] sm:text-sm text-amber-200/90 font-bold truncate">
              ðŸŒŸ Ø£Ø­Ø³Ù†Øª Ù…Ø¬Ù‡ÙˆØ¯Ùƒ ÙŠØ§ <span className="text-white">{currentStudentName}</span>! ØµÙÙ‚ Ø§Ù„Ø¢Ù† Ù„Ø²Ù…Ù„Ø§Ø¦Ùƒ Ø§Ù„Ø£Ø¨Ø·Ø§Ù„!
            </p>
          )}
          {myRevealedRank && (
            <button
              type="button"
              onClick={() => setShowFullPodiumOverride(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer hover:bg-amber-400"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ø´Ø§Ø´Ø© Ø§Ø­ØªÙØ§Ù„ÙŠ Ø§Ù„Ø®Ø§ØµØ©</span>
            </button>
          )}
        </div>

        {/* Animated Podium Stage (2nd - 1st - 3rd) â€” Fits Remaining Height with Zero Scroll */}
        <div className="flex-1 min-h-0 grid grid-cols-3 gap-2 sm:gap-5 items-end pt-6 pb-1 max-w-4xl w-full mx-auto">
          {/* 2nd Place (Silver) */}
          <div
            className={`flex flex-col items-center text-center gap-1.5 sm:gap-2 transition-all duration-700 min-w-0 ${
              isRankRevealed(2) ? 'opacity-100 translate-y-0' : 'opacity-25 translate-y-4 blur-[2px]'
            }`}
          >
            <div className="relative">
              <div className="w-14 h-14 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full border-3 border-sky-300 overflow-hidden bg-slate-800 shadow-[0_0_20px_rgba(125,211,252,0.4)]">
                <img
                  src={getResolvedTraineePhoto(second?.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={second?.fullName || 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù†ÙŠ'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -top-2 -right-1 text-lg sm:text-2xl">ðŸ¥ˆ</span>
            </div>
            <div className="bg-gradient-to-b from-sky-500/25 to-slate-800/80 rounded-2xl p-2 sm:p-3.5 w-full border border-sky-300/60 min-h-[86px] sm:min-h-[116px] flex flex-col justify-center">
              <span className="text-[10px] sm:text-xs font-black text-sky-300 block">Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù†ÙŠ</span>
              <h4 className="text-xs sm:text-base font-black text-white truncate mt-0.5">
                {isRankRevealed(2) ? second?.fullName || '---' : 'Ø¬Ø§Ø±Ù Ø§Ù„Ø¥Ø¹Ù„Ø§Ù†...'}
              </h4>
              {isRankRevealed(2) && (
                <span className="text-xs sm:text-base font-black text-sky-200 inline-flex items-center justify-center gap-1 mt-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-sky-300 text-sky-300" />
                  {second ? second.periodPoints ?? second.totalPoints ?? 0 : 0}
                </span>
              )}
            </div>
          </div>

          {/* 1st Place (Gold Crown Spotlight) */}
          <div
            className={`flex flex-col items-center text-center gap-1.5 sm:gap-2 -translate-y-2 sm:-translate-y-4 transition-all duration-700 min-w-0 ${
              isRankRevealed(1) ? 'opacity-100 translate-y-0 scale-105' : 'opacity-25 translate-y-4 blur-[2px]'
            }`}
          >
            <div className="relative">
              <div className="absolute -top-6 sm:-top-8 left-1/2 -translate-x-1/2">
                <Crown className="w-7 h-7 sm:w-10 sm:h-10 text-amber-300 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-pulse" />
              </div>
              <div className="w-18 h-18 sm:w-24 sm:h-24 lg:w-28 lg:h-28 rounded-full border-4 border-amber-400 overflow-hidden bg-amber-950/60 shadow-[0_0_32px_rgba(251,191,36,0.65)] ring-4 ring-amber-400/30">
                <img
                  src={getResolvedTraineePhoto(champion?.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={champion?.fullName || 'Ø¨Ø·Ù„ Ø§Ù„Ø¬Ù„Ø³Ø©'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-md whitespace-nowrap">
                ðŸ¥‡ Ø§Ù„Ø¨Ø·Ù„
              </span>
            </div>
            <div className="bg-gradient-to-b from-amber-500/35 to-amber-900/40 rounded-2xl p-2.5 sm:p-4 w-full border-2 border-amber-400 shadow-xl min-h-[106px] sm:min-h-[144px] flex flex-col justify-center">
              <div className="flex items-center justify-center gap-1 text-amber-300 mb-0.5">
                <Trophy className="w-4 h-4 fill-amber-400" />
                <span className="text-[10px] sm:text-xs font-black">Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø£ÙˆÙ„</span>
              </div>
              <h3 className="text-xs sm:text-lg font-black text-white truncate">
                {isRankRevealed(1) ? champion?.fullName || 'Ù†Ø¬Ù… Ø§Ù„Ø¬Ù„Ø³Ø©' : 'Ù…Ù† ÙŠØ§ ØªØ±Ù‰ØŸ ðŸ‘‘'}
              </h3>
              {isRankRevealed(1) && (
                <div className="inline-flex items-center justify-center gap-1 mt-1.5 mx-auto px-2.5 sm:px-3.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs sm:text-sm tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-slate-950" />
                  <span>{champion ? champion.periodPoints ?? champion.totalPoints ?? 0 : 0} Ù†Ù‚Ø·Ø©</span>
                </div>
              )}
            </div>
          </div>

          {/* 3rd Place (Bronze) */}
          <div
            className={`flex flex-col items-center text-center gap-1.5 sm:gap-2 transition-all duration-700 min-w-0 ${
              isRankRevealed(3) ? 'opacity-100 translate-y-0' : 'opacity-25 translate-y-4 blur-[2px]'
            }`}
          >
            <div className="relative">
              <div className="w-14 h-14 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full border-3 border-orange-400 overflow-hidden bg-slate-800 shadow-[0_0_20px_rgba(251,146,60,0.4)]">
                <img
                  src={getResolvedTraineePhoto(third?.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={third?.fullName || 'Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù„Ø«'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -top-2 -right-1 text-lg sm:text-2xl">ðŸ¥‰</span>
            </div>
            <div className="bg-gradient-to-b from-orange-500/25 to-slate-800/80 rounded-2xl p-2 sm:p-3.5 w-full border border-orange-400/60 min-h-[78px] sm:min-h-[104px] flex flex-col justify-center">
              <span className="text-[10px] sm:text-xs font-black text-orange-300 block">Ø§Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø«Ø§Ù„Ø«</span>
              <h4 className="text-xs sm:text-base font-black text-white truncate mt-0.5">
                {isRankRevealed(3) ? third?.fullName || '---' : 'Ø¬Ø§Ø±Ù Ø§Ù„Ø¥Ø¹Ù„Ø§Ù†...'}
              </h4>
              {isRankRevealed(3) && (
                <span className="text-xs sm:text-base font-black text-orange-200 inline-flex items-center justify-center gap-1 mt-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
                  {third ? third.periodPoints ?? third.totalPoints ?? 0 : 0}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Actions: Applause + WhatsApp + Close */}
        <div className="shrink-0 flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleClapForHeroes}
            className="flex-1 min-w-[140px] py-2.5 sm:py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>
              ðŸ‘ ØµÙÙ‚ Ù„Ù„Ø£Ø¨Ø·Ø§Ù„ {applauseCount > 0 ? `(${applauseCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="py-2.5 sm:py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Ù…Ø´Ø§Ø±ÙƒØ©</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 sm:py-3 px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm transition-all cursor-pointer"
          >
            Ù…ØªØ§Ø¨Ø¹Ø©
          </button>
        </div>
      </div>
    </div>
  );
};
