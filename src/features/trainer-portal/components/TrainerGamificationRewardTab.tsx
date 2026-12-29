import React, { useState } from 'react';
import { 
  Star, 
  Award, 
  Sparkles, 
  Trophy, 
  Flame, 
  CheckCircle2, 
  Send, 
  Medal, 
  Heart, 
  Coins,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useToast } from '../../../core/notifications/ToastContext';

interface StudentItem {
  code: string;
  name: string;
  avatarUrl: string;
  currentXp: number;
  currentCoins: number;
}

export const TrainerGamificationRewardTab: React.FC = () => {
  const { showToast, celebrate, success } = useToast();

  const [students] = useState<StudentItem[]>([
    {
      code: 'ST-201',
      name: 'أحمد محمود العطار',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      currentXp: 1850,
      currentCoins: 340
    },
    {
      code: 'ST-202',
      name: 'مرام محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      currentXp: 1920,
      currentCoins: 410
    },
    {
      code: 'ST-203',
      name: 'رفيف محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      currentXp: 2100,
      currentCoins: 500
    },
    {
      code: 'ST-204',
      name: 'لين محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      currentXp: 1400,
      currentCoins: 210
    },
    {
      code: 'ST-205',
      name: 'نيروز محمد صلاح',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      currentXp: 1650,
      currentCoins: 290
    }
  ]);

  const [selectedStudentCode, setSelectedStudentCode] = useState('ST-201');
  const [rewardReason, setRewardReason] = useState('تميز استثنائي في حل خوارزمية البحث الثنائي 🚀');
  const [selectedBadge, setSelectedBadge] = useState('STAR_OF_WEEK');

  // Comprehensive Evaluation State
  const [logicRating, setLogicRating] = useState(5);
  const [commitmentRating, setCommitmentRating] = useState(5);
  const [creativityRating, setCreativityRating] = useState(4);
  const [teamworkRating, setTeamworkRating] = useState(5);

  const selectedStudent = students.find(s => s.code === selectedStudentCode) || students[0];

  const handleAwardInstantXp = (xp: number, coins: number) => {
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    celebrate(`🎉 تم منح +${xp} نقطة XP و +${coins} عملة ذهبية للمتدرب (${selectedStudent.name})!`);
  };

  const handleNominateBadge = (badgeTitle: string) => {
    confetti({ particleCount: 140, spread: 90 });
    celebrate(`🏆 تم ترشيح ومنح وسام (${badgeTitle}) للمتدرب (${selectedStudent.name}) وإضافته لبروفايله الرقمي!`);
  };

  const handleSaveComprehensiveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    success(`✓ تم توثيق التقييم الشامل للمتدرب (${selectedStudent.name}) وإصدار توصية الشهادة التقديرية!`);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>نظام النقاط والمكافآت والتقييم الشامل (Gamification & Recognition)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            إسناد نقاط الـ XP والعملات فورياً، ترشيح أوسمة التميز، والتقييم النهائي للمهارات
          </p>
        </div>

        <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-4 py-2 rounded-2xl">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          <span className="text-xs text-amber-300 font-bold">محرك التحفيز والتتويج الحي</span>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        
        {/* Column 1: Instant XP & Badge Awarding */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>إسناد نقاط الـ XP الفورية والعملات</span>
            </h4>
            <span className="text-[10px] text-amber-400 font-bold bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
              إشعار فوري لولي الأمر
            </span>
          </div>

          {/* Student Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">اختر المتدرب المستحق:</label>
            <select
              value={selectedStudentCode}
              onChange={(e) => setSelectedStudentCode(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-bold focus:outline-none focus:border-amber-500"
            >
              {students.map(st => (
                <option key={st.code} value={st.code}>
                  {st.code} - {st.name} (رصيده الحالي: {st.currentXp} XP)
                </option>
              ))}
            </select>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">سبب ومناسبة المكافأة:</label>
            <input
              type="text"
              value={rewardReason}
              onChange={(e) => setRewardReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Instant Point Buttons Grid */}
          <div className="space-y-2 pt-1">
            <span className="text-xs font-bold text-slate-300 block">اختر باقة النقاط الممنوحة:</span>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { xp: 25, coins: 5, label: '+25 XP' },
                { xp: 50, coins: 10, label: '+50 XP' },
                { xp: 100, coins: 25, label: '+100 XP' },
                { xp: 200, coins: 50, label: '+200 XP' },
                { xp: 350, coins: 75, label: '+350 XP' },
                { xp: 500, coins: 100, label: '+500 XP' }
              ].map(item => (
                <button
                  key={item.xp}
                  type="button"
                  onClick={() => handleAwardInstantXp(item.xp, item.coins)}
                  className="py-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-2xl font-black text-xs cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-xs flex flex-col items-center justify-center gap-0.5"
                >
                  <span className="text-sm">{item.label}</span>
                  <span className="text-[10px] text-amber-400/80 font-mono">+{item.coins} عملة 🪙</span>
                </button>
              ))}
            </div>
          </div>

          {/* Honor Badges Nomination */}
          <div className="border-t border-slate-800 pt-4 space-y-3">
            <span className="text-xs font-bold text-slate-300 block">ترشيح أوسمة الشرف الرقمية:</span>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'STAR_OF_WEEK', title: 'نجم الأسبوع ⭐', icon: Star, color: 'text-amber-400' },
                { id: 'CODE_SPEED', title: 'أسرع كود معملي ⚡', icon: Flame, color: 'text-rose-400' },
                { id: 'COMMITMENT', title: 'بطل الالتزام والحضور 🛡️', icon: ShieldCheck, color: 'text-emerald-400' },
                { id: 'INNOVATOR', title: 'المبتكر البرمجي 💻', icon: Award, color: 'text-cyan-400' }
              ].map(badge => {
                const Icon = badge.icon;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => handleNominateBadge(badge.title)}
                    className="p-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer transition-all text-right"
                  >
                    <Icon className={`w-4 h-4 ${badge.color} shrink-0`} />
                    <span className="truncate">{badge.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Column 2: End-of-Course Comprehensive Evaluation & Certificates */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              <span>التقييم الشامل ورصد مهارات الدورة</span>
            </h4>
            <span className="text-[10px] text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900 font-bold">
              تقرير التخرج النهائي
            </span>
          </div>

          <form onSubmit={handleSaveComprehensiveEvaluation} className="space-y-4">
            
            {/* Skill 1: Programming Logic */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-white">المنطق البرمجي والتفكير الخوارزمي:</span>
                <span className="text-amber-400 font-bold font-mono">{logicRating} / 5 ⭐</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={logicRating}
                onChange={(e) => setLogicRating(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            {/* Skill 2: Attendance & Commitment */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-white">الالتزام بمواعيد الحصص والتسليم:</span>
                <span className="text-emerald-400 font-bold font-mono">{commitmentRating} / 5 ⭐</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={commitmentRating}
                onChange={(e) => setCommitmentRating(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Skill 3: Creativity */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-white">الإبداع وتطوير الحلول البرمجية:</span>
                <span className="text-purple-400 font-bold font-mono">{creativityRating} / 5 ⭐</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={creativityRating}
                onChange={(e) => setCreativityRating(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            {/* Skill 4: Teamwork */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-white">العمل الجماعي والمشاركة المعملية:</span>
                <span className="text-cyan-400 font-bold font-mono">{teamworkRating} / 5 ⭐</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={teamworkRating}
                onChange={(e) => setTeamworkRating(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            {/* Endorsement Note */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">شهادة المدرب والتوصية الختامية:</label>
              <textarea
                rows={2}
                defaultValue="متدرب مجتهد ويمتلك شغفاً حقيقياً في البرمجة والتفكير المنطقي، وأرشحه للاستمرار في المسار المتقدم."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl cursor-pointer shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>حفظ التقييم الشامل واعتماد الشهادة التقديرية ✓</span>
            </button>

          </form>
        </div>

      </div>

    </div>
  );
};
