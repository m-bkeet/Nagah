import React, { useState } from 'react';
import { Check, Copy, MessageCircle, ShieldAlert, Sparkles, TrendingUp, Trophy } from 'lucide-react';

export interface NagahHootQuestionStatItem {
  questionId: string;
  questionIndex: number;
  questionText: string;
  correctOptionText?: string;
  attempts: number;
  correct: number;
  wrong: number;
  accuracyPct: number;
}

export interface NagahHootSpecialAwardItem {
  key: string;
  title: string;
  emoji: string;
  playerId: string;
  nickname: string;
  avatar?: string;
  detail: string;
}

export interface NagahHootSummaryPlayer {
  id: string;
  nickname: string;
  realName?: string;
  score: number;
  streak: number;
  maxStreak?: number;
  correctCount: number;
  answeredCount: number;
  accuracyPct?: number;
  avgResponseMs?: number;
  starsEarned?: number;
}

interface NagahHootSummaryCardProps {
  title: string;
  courseName?: string;
  groupName?: string;
  players: NagahHootSummaryPlayer[];
  questionsCount: number;
  questionsPlayed?: number;
  endedEarly?: boolean;
  questionStats?: Record<string, NagahHootQuestionStatItem>;
  missedQuestions?: NagahHootQuestionStatItem[];
  easiestQuestion?: NagahHootQuestionStatItem | null;
  specialAwards?: NagahHootSpecialAwardItem[];
  activeGroupCupRank?: {
    groupName: string;
    rank: number;
    totalCenterGroups: number;
  } | null;
  masteryRoundCount?: number;
  onStartMasteryGuard: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const NagahHootSummaryCard: React.FC<NagahHootSummaryCardProps> = ({
  title,
  courseName,
  groupName,
  players,
  questionsCount,
  questionsPlayed,
  endedEarly = false,
  questionStats = {},
  missedQuestions = [],
  easiestQuestion = null,
  specialAwards = [],
  activeGroupCupRank,
  masteryRoundCount = 0,
  onStartMasteryGuard,
  onShowToast
}) => {
  const [copied, setCopied] = useState(false);

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const effectivePlayed = questionsPlayed && questionsPlayed > 0 ? questionsPlayed : questionsCount;
  const totalQ = Math.max(1, effectivePlayed);
  const totalParticipants = sortedPlayers.length;

  const avgMasteryPct =
    totalParticipants > 0
      ? Math.min(
          100,
          Math.round(
            sortedPlayers.reduce(
              (acc, p) => acc + (Math.min(p.correctCount || 0, totalQ) / totalQ) * 100,
              0
            ) / totalParticipants
          )
        )
      : 0;

  const maxStreak = sortedPlayers.reduce(
    (mx, p) => Math.max(mx, Number(p.maxStreak ?? p.streak) || 0),
    0
  );
  const hardestQuestion =
    missedQuestions[0] ||
    Object.values(questionStats)
      .filter((qs) => qs.attempts > 0)
      .sort((a, b) => a.accuracyPct - b.accuracyPct)[0] ||
    null;

  const topEasiest =
    easiestQuestion ||
    Object.values(questionStats)
      .filter((qs) => qs.attempts > 0 && (!hardestQuestion || qs.questionId !== hardestQuestion.questionId))
      .sort((a, b) => b.accuracyPct - a.accuracyPct)[0] ||
    null;

  const buildWhatsAppMessage = () => {
    const lines: string[] = [];
    lines.push(`🏆 *تقرير تحدي نجاح هوت المباشر*`);
    lines.push(`📘 *الموضوع:* ${title}`);
    if (groupName || courseName) {
      lines.push(`👥 *المجموعة:* ${[groupName, courseName].filter(Boolean).join(' · ')}`);
    }
    if (endedEarly && effectivePlayed < questionsCount) {
      lines.push(`⏱️ *إنهاء مبكر بواسطة المدرب:* تم احتساب ${effectivePlayed} من أصل ${questionsCount} سؤالاً`);
    }
    if (masteryRoundCount > 0) {
      lines.push(`🛡️ *جولة حارس الإتقان رقم:* ${masteryRoundCount}`);
    }
    lines.push('');
    lines.push(`📊 *إتقان المجموعة:* ${avgMasteryPct}% | *المشاركون:* ${totalParticipants} | *أطول سلسلة:* ${maxStreak}`);

    if (sortedPlayers.length > 0) {
      lines.push('');
      lines.push(`🥇 *أوائل الأبطال:*`);
      const medals = ['🥇', '🥈', '🥉'];
      sortedPlayers.slice(0, 3).forEach((p, idx) => {
        const starText = p.starsEarned ? ` · ★ ${p.starsEarned}` : '';
        lines.push(`${medals[idx] || '⭐'} ${p.realName || p.nickname} — ${p.score} نقطة (${p.correctCount}/${totalQ})${starText}`);
      });
    }

    if (specialAwards.length > 0) {
      lines.push('');
      lines.push(`✨ *أوسمة التميز في الجولة:*`);
      specialAwards.slice(0, 3).forEach((a) => {
        lines.push(`${a.emoji} *${a.title}:* ${a.nickname} (${a.detail})`);
      });
    }

    if (hardestQuestion) {
      lines.push('');
      lines.push(`🎯 *نقطة للمراجعة بالمنزل (أصعب سؤال · دقة ${hardestQuestion.accuracyPct}%):*`);
      lines.push(`• ${hardestQuestion.questionText}`);
      if (hardestQuestion.correctOptionText) {
        lines.push(`✅ الإجابة النموذجية: ${hardestQuestion.correctOptionText}`);
      }
    }

    if (activeGroupCupRank) {
      lines.push('');
      lines.push(
        `🏅 *ترتيب المجموعة بكأس المركز:* المركز #${activeGroupCupRank.rank} من ${activeGroupCupRank.totalCenterGroups}`
      );
    }

    lines.push('');
    lines.push('✨ مع خالص التمنيات بالتفوق — مركز النجاح للتدريب والاستشارات');
    return lines.join('\n');
  };

  const whatsappText = buildWhatsAppMessage();
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      onShowToast('تم نسخ ملخص الجولة الجاهز لإرساله على واتساب المجموعة أو أولياء الأمور!', 'success');
      setTimeout(() => setCopied(false), 2400);
    } catch {
      onShowToast('تعذر النسخ التلقائي — يمكنك استخدام زر فتح واتساب مباشرة.', 'info');
    }
  };

  return (
    <div
      dir="rtl"
      className="bg-slate-950/90 border border-indigo-500/40 rounded-2xl p-3.5 max-w-2xl mx-auto text-right space-y-3 shadow-xl"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="text-xs sm:text-sm font-black text-white">
                ملخص الجولة الفوري {masteryRoundCount > 0 ? `(حارس الإتقان #${masteryRoundCount})` : ''}
              </h4>
              {endedEarly && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-black text-amber-200 tabular-nums">
                  إنهاء مبكر · {totalQ}/{questionsCount}
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400">
              تقرير ذكي محلي بدون استهلاك أي كوتا — جاهز للمشاركة الفورية
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleCopySummary}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-black text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-sky-400" />}
            <span>{copied ? 'تم النسخ' : 'نسخ لواتساب'}</span>
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1 whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>إرسال واتساب</span>
          </a>
        </div>
      </div>

      {/* 3 Compact Telemetry Cards */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2">
          <div className="text-[10px] font-bold text-slate-400">إتقان المجموعة</div>
          <div className="text-base sm:text-lg font-black text-emerald-400 font-mono tabular-nums mt-0.5">
            {avgMasteryPct}%
          </div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2">
          <div className="text-[10px] font-bold text-slate-400 flex items-center justify-center gap-1">
            <TrendingUp className="w-3 h-3 text-amber-400" />
            <span>أعلى سلسلة</span>
          </div>
          <div className="text-base sm:text-lg font-black text-amber-300 font-mono tabular-nums mt-0.5">
            x{maxStreak}
          </div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2">
          <div className="text-[10px] font-bold text-slate-400 flex items-center justify-center gap-1">
            <Trophy className="w-3 h-3 text-indigo-400" />
            <span>أسئلة للمراجعة</span>
          </div>
          <div className="text-base sm:text-lg font-black text-rose-300 font-mono tabular-nums mt-0.5">
            {missedQuestions.length}
          </div>
        </div>
      </div>

      {/* Special Awards Mini Row */}
      {specialAwards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          {specialAwards.slice(0, 3).map((aw) => (
            <div
              key={aw.key}
              className="bg-slate-900/90 border border-amber-400/25 rounded-xl px-2.5 py-2 flex items-center gap-2"
            >
              <span className="text-lg shrink-0">{aw.emoji}</span>
              <div className="min-w-0">
                <div className="text-[10px] font-black text-amber-300 truncate">{aw.title}</div>
                <div className="text-xs font-black text-white truncate">{aw.nickname}</div>
                <div className="text-[10px] font-bold text-slate-400 truncate tabular-nums">{aw.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Easiest & Hardest Questions Callout */}
      {(hardestQuestion || topEasiest) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {hardestQuestion && (
            <div className="bg-rose-950/35 border border-rose-500/35 rounded-xl p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-black text-rose-200">
                <span className="flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>أكثر سؤال احتاج تركيزاً</span>
                </span>
                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/30 font-mono tabular-nums text-[10px]">
                  دقة {hardestQuestion.accuracyPct}% ({hardestQuestion.wrong} خطأ)
                </span>
              </div>
              <p className="text-xs font-bold text-white leading-snug line-clamp-2" dir="auto">
                {hardestQuestion.questionText}
              </p>
              {hardestQuestion.correctOptionText && (
                <div className="text-[11px] font-bold text-emerald-300 truncate" dir="auto">
                  ✓ الإجابة الصحيحة: {hardestQuestion.correctOptionText}
                </div>
              )}
            </div>
          )}

          {topEasiest && (
            <div className="bg-emerald-950/30 border border-emerald-500/35 rounded-xl p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-black text-emerald-200">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>أكثر سؤال أتقنه الطلاب</span>
                </span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/30 font-mono tabular-nums text-[10px]">
                  دقة {topEasiest.accuracyPct}% ({topEasiest.correct} صح)
                </span>
              </div>
              <p className="text-xs font-bold text-white leading-snug line-clamp-2" dir="auto">
                {topEasiest.questionText}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Mastery Guard 2x Re-Run Launcher */}
      {missedQuestions.length > 0 ? (
        <button
          type="button"
          onClick={onStartMasteryGuard}
          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            إطلاق جولة حارس الإتقان ({missedQuestions.length} أسئلة أخطأ فيها الطلاب · نقاط مضاعفة 2x)
          </span>
        </button>
      ) : (
        <div className="px-3 py-2 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-center text-[11px] font-bold text-emerald-200">
          ✅ إتقان تام! لم يُسجَّل أي سؤال بأخطاء في هذه الجولة.
        </div>
      )}
    </div>
  );
};
