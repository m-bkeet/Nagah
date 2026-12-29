// ============================================================================
// Nagah Domain: Top 3 Showcase (منصة المتميزين)
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { Trophy, Medal, Crown, Star, Sparkles, Award, ExternalLink } from 'lucide-react';
import { Top3Entry } from '../../types/portfolio';

interface Top3ShowcaseProps {
  entries: Top3Entry[];
  title?: string;
  subtitle?: string;
  onSelectEntry?: (entry: Top3Entry) => void;
}

export const Top3Showcase: React.FC<Top3ShowcaseProps> = ({
  entries,
  title = 'منصة المتميزين (Top 3 Showcase)',
  subtitle = 'تكريم الطلاب المتفوقين وأفضل المشروعات البرمجية المعتمدة للحصة',
  onSelectEntry,
}) => {
  const top1 = entries.find(e => e.rank === 1);
  const top2 = entries.find(e => e.rank === 2);
  const top3 = entries.find(e => e.rank === 3);

  const getRankBadge = (rank: 1 | 2 | 3) => {
    switch (rank) {
      case 1:
        return {
          bg: 'bg-gradient-to-b from-amber-400 to-amber-600',
          border: 'border-amber-400',
          glow: 'shadow-amber-500/30',
          textColor: 'text-amber-300',
          label: 'المركز الأول (Top 1)',
          icon: <Crown size={18} className="text-amber-200 fill-amber-300" />,
        };
      case 2:
        return {
          bg: 'bg-gradient-to-b from-slate-300 to-slate-500',
          border: 'border-slate-300',
          glow: 'shadow-slate-400/20',
          textColor: 'text-slate-200',
          label: 'المركز الثاني (Top 2)',
          icon: <Medal size={18} className="text-slate-200 fill-slate-300" />,
        };
      case 3:
        return {
          bg: 'bg-gradient-to-b from-amber-700 to-amber-900',
          border: 'border-amber-700',
          glow: 'shadow-amber-800/20',
          textColor: 'text-amber-400',
          label: 'المركز الثالث (Top 3)',
          icon: <Award size={18} className="text-amber-500" />,
        };
    }
  };

  const renderCard = (entry?: Top3Entry, rank: 1 | 2 | 3 = 1) => {
    const badge = getRankBadge(rank);
    if (!entry) {
      return (
        <div className="flex-1 bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-6 text-center flex flex-col items-center justify-center min-h-[220px]">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 mb-2">
            <Trophy size={18} />
          </div>
          <p className="text-xs text-slate-500 font-bold">{badge.label}</p>
          <p className="text-[10px] text-slate-600 mt-1">بانتظار تتويج الطالب في الجلسة</p>
        </div>
      );
    }

    const isTop1 = rank === 1;

    return (
      <div
        key={entry.id}
        onClick={() => onSelectEntry?.(entry)}
        className={`relative flex-1 bg-slate-900/90 border rounded-3xl p-5 transition-all duration-300 hover:scale-[1.02] cursor-pointer flex flex-col justify-between ${
          isTop1
            ? 'border-amber-500/50 shadow-xl shadow-amber-500/10 md:-translate-y-2'
            : rank === 2
            ? 'border-slate-700/80 hover:border-slate-500'
            : 'border-amber-900/40 hover:border-amber-700'
        }`}
      >
        {/* Crown Badge */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950 border border-slate-800">
            {badge.icon}
            <span className={`text-xs font-black ${badge.textColor}`}>{badge.label}</span>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold">
            <Star size={11} className="fill-amber-400 text-amber-400" />
            <span>+{entry.pointsAwarded} نقطة</span>
          </div>
        </div>

        {/* Student Info */}
        <div className="flex items-center gap-3 mb-3">
          <div className="relative">
            <img
              src={entry.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
              alt={entry.studentName}
              className={`w-12 h-12 rounded-2xl object-cover border-2 ${badge.border}`}
              referrerPolicy="no-referrer"
            />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-950 border border-slate-700 flex items-center justify-center text-[10px] font-mono font-black text-amber-400">
              {rank}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-extrabold text-white truncate">{entry.studentName}</h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/60">
                {entry.studentCode}
              </span>
              <span className="text-[10px] text-slate-400 truncate">{entry.branchName}</span>
            </div>
          </div>
        </div>

        {/* Project Thumbnail & Title */}
        <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80 mb-3">
          {entry.achievementImage && (
            <div className="relative h-24 rounded-xl overflow-hidden mb-2">
              <img
                src={entry.achievementImage}
                alt={entry.achievementTitle}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
            </div>
          )}
          <p className="text-xs font-bold text-slate-200 line-clamp-1">{entry.achievementTitle}</p>
          <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{entry.groupName}</p>
        </div>

        {/* Attribution */}
        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-800/60">
          <span>المدرب: <strong className="text-slate-300">{entry.awardedByTrainerName}</strong></span>
          <span className="font-mono">{entry.date}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-950/70 border border-slate-800/90 rounded-3xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
            <Trophy size={20} />
          </div>
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <span>{title}</span>
              <Sparkles size={14} className="text-amber-400" />
            </h3>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        {/* Render Order: Top 2 on left, Top 1 in center, Top 3 on right */}
        {renderCard(top2, 2)}
        {renderCard(top1, 1)}
        {renderCard(top3, 3)}
      </div>
    </div>
  );
};
