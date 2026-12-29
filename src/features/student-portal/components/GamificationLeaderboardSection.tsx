import React, { useState } from 'react';
import { 
  Trophy, 
  Flame, 
  Sparkles, 
  Award, 
  ShoppingBag, 
  Coins, 
  CheckCircle2, 
  Zap, 
  Star, 
  Percent, 
  Monitor, 
  Crown, 
  ChevronRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { GamificationLeaderboardEntry, RewardCatalogItem } from '../types/studentPortalTypes';
import { MOCK_LEADERBOARD, MOCK_REWARDS_CATALOG } from '../data/mockStudentPortalData';
import { useToast } from '../../../core/notifications/ToastContext';

interface GamificationLeaderboardSectionProps {
  studentName: string;
  studentCode: string;
  currentXp: number;
  currentCoins: number;
  streakDays: number;
  badges: Array<{ id: string; nameArabic: string; icon: string }>;
  onRedeemReward?: (costXp: number, rewardTitle: string) => void;
}

export const GamificationLeaderboardSection: React.FC<GamificationLeaderboardSectionProps> = ({
  studentName,
  studentCode,
  currentXp,
  currentCoins,
  streakDays,
  badges,
  onRedeemReward
}) => {
  const { showToast, celebrate } = useToast();
  const [leaderboard] = useState<GamificationLeaderboardEntry[]>(MOCK_LEADERBOARD);
  const [rewardsCatalog, setRewardsCatalog] = useState<RewardCatalogItem[]>(MOCK_REWARDS_CATALOG);
  const [activeTab, setActiveTab] = useState<'LEADERBOARD' | 'STORE' | 'BADGES'>('LEADERBOARD');

  const handleRedeem = (reward: RewardCatalogItem) => {
    if (currentXp < reward.costXp) {
      showToast(`عفواً، رصيد نقاطك (${currentXp} XP) غير كافٍ لاستبدال هذه المكافأة (${reward.costXp} XP)`, 'error');
      return;
    }

    setRewardsCatalog(prev => prev.map(r => r.id === reward.id ? { ...r, isRedeemed: true } : r));
    
    if (onRedeemReward) {
      onRedeemReward(reward.costXp, reward.titleArabic);
    }
    celebrate(`🎉 تم استبدال المكافأة: "${reward.titleArabic}" بنجاح! تم إرسال الكوبون إلى ملفك الشخصي.`);
  };

  return (
    <div className="space-y-6">
      
      {/* Wallet & Gamification Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-amber-950/60 to-slate-900 border border-amber-500/40 rounded-3xl p-5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-amber-300 font-bold block">محفظة نقاط التميز (XP)</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black font-mono text-amber-400">{currentXp}</span>
              <span className="text-xs text-amber-300">نقطة خبرة</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">جاهزة للاستبدال بالمكافآت</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 shadow-md">
            <Zap className="w-7 h-7" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-950/60 to-slate-900 border border-orange-500/40 rounded-3xl p-5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-orange-300 font-bold block">سلسلة التعلم والانضباط (Streak)</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black font-mono text-orange-400">{streakDays}</span>
              <span className="text-xs text-orange-300">يوماً متتالياً 🔥</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">مكافأة مضاعفة 1.5x</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-orange-500/20 border border-orange-500/40 text-orange-400 shadow-md">
            <Flame className="w-7 h-7" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-500/40 rounded-3xl p-5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-indigo-300 font-bold block">أوسمة الشرف والتكريم</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black font-mono text-indigo-400">{badges.length}</span>
              <span className="text-xs text-indigo-300">أوسمة استحقاق</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">المرتبة الثانية على الدفعة</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 shadow-md">
            <Trophy className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Sub navigation tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('LEADERBOARD')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'LEADERBOARD'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <Crown className="w-4 h-4" />
          <span>لوحة الشرف والأوائل (Leaderboard)</span>
        </button>

        <button
          onClick={() => setActiveTab('STORE')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'STORE'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>متجر استبدال النقاط والمكافآت</span>
        </button>

        <button
          onClick={() => setActiveTab('BADGES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'BADGES'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>خزانة الأوسمة والميداليات ({badges.length})</span>
        </button>
      </div>

      {/* LEADERBOARD VIEW */}
      {activeTab === 'LEADERBOARD' && (
        <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <span>لوحة الشرف الأكاديمية (Top Students)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">ترتيب المتدربين وفق نقاط التميز والانضباط وتسليم التكليفات</p>
            </div>

            <div className="text-xs text-amber-400 font-bold bg-amber-950/60 border border-amber-500/30 px-3 py-1 rounded-xl">
              تحديث دوري أسبوعي
            </div>
          </div>

          <div className="space-y-2.5">
            {leaderboard.map((entry) => (
              <div 
                key={entry.studentCode}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  entry.isCurrentUser
                    ? 'bg-amber-500/15 border-amber-400/80 shadow-lg ring-1 ring-amber-400/40'
                    : 'bg-[#131c31] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  {/* Rank Badge */}
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs font-mono shadow ${
                    entry.rank === 1
                      ? 'bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-950'
                      : entry.rank === 2
                      ? 'bg-slate-300 text-slate-950'
                      : entry.rank === 3
                      ? 'bg-amber-700 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
                  </div>

                  <img
                    src={entry.avatarUrl}
                    alt={entry.nameArabic}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700 bg-slate-900"
                  />

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-white">{entry.nameArabic}</h4>
                      {entry.isCurrentUser && (
                        <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.5 rounded">
                          أنت
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                      <span>{entry.courseNameArabic}</span>
                      <span>•</span>
                      <span className="text-orange-400 font-mono font-bold">{entry.streakDays} أيام 🔥</span>
                    </div>
                  </div>
                </div>

                <div className="text-left">
                  <span className="text-base sm:text-lg font-black font-mono text-amber-400 block">
                    {entry.xpPoints} XP
                  </span>
                  <span className="text-[10px] text-slate-400 block">{entry.badgesCount} أوسمة</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REWARD STORE VIEW */}
      {activeTab === 'STORE' && (
        <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-400" />
                <span>متجر المكافآت وامتيازات التميز</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">استبدل نقاط خبرتك بخصومات حقيقية وتذاكر ورش عمل مجانية</p>
            </div>

            <div className="text-xs text-amber-300 bg-slate-900 px-3 py-1 rounded-xl border border-slate-800 font-mono font-bold">
              رصيدك الحالي: {currentXp} XP
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rewardsCatalog.map((rew) => {
              const canAfford = currentXp >= rew.costXp;
              return (
                <div 
                  key={rew.id}
                  className="p-4 bg-[#131c31] border border-slate-800 hover:border-slate-700 rounded-2xl space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-950/80 text-amber-300 border border-amber-800">
                        {rew.category === 'DISCOUNT' && '🏷️ خصم أكاديمي'}
                        {rew.category === 'WORKSHOP' && '🎟️ ورشة مجانية'}
                        {rew.category === 'LAB_PRIVILEGE' && '💻 ترقية معمل'}
                        {rew.category === 'CERTIFICATE' && '📜 شهادة فاخرة'}
                      </span>
                      <span className="text-xs font-black font-mono text-amber-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {rew.costXp} XP
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white">{rew.titleArabic}</h4>
                    <p className="text-xs text-slate-400">{rew.descriptionArabic}</p>
                  </div>

                  <div className="pt-2">
                    {rew.isRedeemed ? (
                      <div className="w-full py-2 bg-emerald-950 border border-emerald-700 text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>تم الاستبدال بنجاح (الكود جاهز)</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleRedeem(rew)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-md'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>{canAfford ? 'استبدال النقاط الآن' : 'نقاطك غير كافية'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BADGES VAULT VIEW */}
      {activeTab === 'BADGES' && (
        <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span>خزانة الأوسمة وميداليات الاستحقاق المكتسبة</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">أوسمة تمنح تلقائياً عند إتمام الإنجازات الأكاديمية والمواظبة</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {badges.map((b) => (
              <div 
                key={b.id}
                className="p-4 bg-[#131c31] border border-slate-800 hover:border-amber-500/40 rounded-2xl text-center space-y-2 hover:bg-amber-950/10 transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 shadow-md">
                  <Trophy className="w-6 h-6" />
                </div>
                <h4 className="text-xs font-bold text-white">{b.nameArabic}</h4>
                <span className="text-[10px] text-emerald-400 font-bold block">✓ مكتمل وممنوح</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
