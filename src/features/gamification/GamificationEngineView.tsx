import React, { useState } from 'react';
import { 
  Trophy, 
  Star, 
  Award, 
  Flame, 
  Crown, 
  Medal, 
  Sparkles, 
  Users,
  ShieldAlert,
  Zap,
  Swords,
  Gauge,
  Layers,
  Scale
} from 'lucide-react';
import { Card, SectionHeader, Badge, Button, Tabs } from '../../core/design-system';
import { LiveLeaderboardEntry, Badge as BadgeType, ScoringStrategy } from '../../types';
import { PodiumCeremonyModal } from '../../components/PodiumCeremonyModal';

export const GamificationEngineView: React.FC = () => {
  const [activeTab, setActiveTab] = useState('leaderboard-spec');
  const [isCeremonyOpen, setIsCeremonyOpen] = useState(false);

  const sampleLeaderboard: LiveLeaderboardEntry[] = [
    {
      studentId: 'STU-101',
      studentNameArabic: 'أحمد محمود',
      sessionPoints: 145,
      totalPoints: 2450,
      starsCount: 48,
      rank: 1,
      recentDelta: 20,
      activeBadges: ['SPEED_DEMON', 'PERFECT_SCORE', 'COMBO_MASTER'],
    },
    {
      studentId: 'STU-102',
      studentNameArabic: 'سارة خالد',
      sessionPoints: 120,
      totalPoints: 2180,
      starsCount: 42,
      rank: 2,
      recentDelta: 10,
      activeBadges: ['CREATIVE_SOLUTION'],
    },
    {
      studentId: 'STU-105',
      studentNameArabic: 'مريم علي',
      sessionPoints: 95,
      totalPoints: 1890,
      starsCount: 35,
      rank: 3,
      recentDelta: 5,
      activeBadges: ['HELPING_PEERS'],
    },
    {
      studentId: 'STU-103',
      studentNameArabic: 'عمر ياسين',
      sessionPoints: 70,
      totalPoints: 1420,
      starsCount: 28,
      rank: 4,
      activeBadges: [],
    },
  ];

  const badgesCatalog: BadgeType[] = [
    { id: 'b1', code: 'SPEED_DEMON', nameArabic: 'صاروخ الكود (Speed Demon)', descriptionArabic: 'أول من سلم التمرين البرمجي بنجاح تام', iconName: 'Flame', rarity: 'EPIC', bonusPoints: 50 },
    { id: 'b2', code: 'PERFECT_SCORE', nameArabic: 'العلامة الكاملة (Accuracy Master)', descriptionArabic: 'حل جميع أسئلة التحدي بدون أي خطأ', iconName: 'Star', rarity: 'RARE', bonusPoints: 30 },
    { id: 'b3', code: 'CREATIVE_SOLUTION', nameArabic: 'المبرمج المبتكر', descriptionArabic: 'تقديم فكرة إبداعية ومميزة في كتابة الكود', iconName: 'Sparkles', rarity: 'LEGENDARY', bonusPoints: 100 },
    { id: 'b4', code: 'HELPING_PEERS', nameArabic: 'روح الفريق', descriptionArabic: 'مساعدة زميل في فهم مشكلة برمجية بعد إذن المدرب', iconName: 'Users', rarity: 'COMMON', bonusPoints: 20 },
    { id: 'b5', code: 'COMBO_MASTER', nameArabic: 'ملك السلسلة (Combo Master)', descriptionArabic: 'إحراز 10 إجابات صحيحة متتالية دون انقطاع', iconName: 'Zap', rarity: 'EPIC', bonusPoints: 75 },
    { id: 'b6', code: 'TEAM_TITAN', nameArabic: 'بطل معركة الفرق', descriptionArabic: 'قيادة الفريق للفوز بتحدي المعمل الجماعي', iconName: 'Swords', rarity: 'RARE', bonusPoints: 40 },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="محرك التحفيز والأنظمة الجماعية (Gamification Engine)"
        subtitle="شريط الصدارة الحي، معارك الفرق (Team Battle)، مضاعف الكومبو، مؤشر طاقة الفصل، ونموذج السرعة والدقة المزدوج"
        badgeText="Gamification Core"
        badgeVariant="accent"
      />

      <Tabs
        items={[
          { id: 'leaderboard-spec', label: 'لوحة الصدارة الحية (Live Leaderboard Spec)' },
          { id: 'speed-accuracy', label: 'نموذج السرعة + الدقة (Speed + Accuracy Engine)' },
          { id: 'combo-energy', label: 'الكومبو وطاقة الفصل (Combo & Class Energy)' },
          { id: 'team-battle', label: 'معارك الفرق (Team Battle Engine)' },
          { id: 'badges', label: 'دليل الأوسمة والإنجازات (Badges Catalog)' },
          { id: 'avatar-rules', label: 'قواعد احتفال الصورة (Avatar Safety)' },
        ]}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'leaderboard-spec' && (
        <div className="space-y-6">
          {/* Podium Ceremony Trigger */}
          <div className="bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-transparent border border-amber-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-amber-500/20 rounded-2xl flex items-center justify-center border border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                <Trophy className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-1">منصة تكريم الأبطال وحفل نجوم الجلسة الحماسي 🏆</h3>
                <p className="text-sm text-slate-400">اضغط لبدء حفل التتويج التفاعلي، إعلان الأبطال من الثالث للأول مع مؤثرات صوتية وتصفيق ونطق الأسماء!</p>
              </div>
            </div>
            <button 
              onClick={() => setIsCeremonyOpen(true)}
              className="flex-shrink-0 flex items-center gap-2 px-8 py-4 rounded-xl text-lg font-black bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-900 transition-all shadow-[0_0_30px_rgba(245,158,11,0.4)] hover:scale-105"
            >
              🎉 بدء حفل إظهار نجوم الجلسة
            </button>
          </div>

          {/* Live Bar Preview */}
          <Card variant="highlight" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">شريط الصدارة التفاعلي للحصة الحالية</h3>
              </div>
              <Badge variant="accent">ClassPoint Style Live Overlay</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {sampleLeaderboard.slice(0, 3).map((stu) => (
                <div
                  key={stu.studentId}
                  className={`p-4 rounded-2xl border text-center space-y-2 relative overflow-hidden ${
                    stu.rank === 1
                      ? 'bg-gradient-to-b from-amber-950/60 to-slate-900 border-amber-500/60'
                      : stu.rank === 2
                      ? 'bg-gradient-to-b from-slate-800/80 to-slate-900 border-slate-600'
                      : 'bg-gradient-to-b from-amber-950/30 to-slate-900 border-amber-700/40'
                  }`}
                >
                  <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-950/80 border border-slate-700 font-extrabold text-sm text-white">
                    {stu.rank === 1 ? <Crown className="w-4 h-4 text-amber-400" /> : `#${stu.rank}`}
                  </div>
                  <div className="font-bold text-white text-sm">{stu.studentNameArabic}</div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs font-extrabold text-amber-400">{stu.sessionPoints} نقطة</span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-indigo-300 font-semibold">{stu.starsCount} ⭐</span>
                  </div>
                  {stu.recentDelta && (
                    <div className="text-[10px] text-emerald-400 font-mono">+{stu.recentDelta} pts الآن</div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* Full Table Spec */}
          <Card className="space-y-4">
            <h3 className="text-base font-bold text-white">دفتر النقاط التراكمي للطلاب</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 pr-2">الترتيب</th>
                    <th className="pb-3">الطالب</th>
                    <th className="pb-3">نقاط الحصة</th>
                    <th className="pb-3">المجموع الكلي</th>
                    <th className="pb-3">النجوم</th>
                    <th className="pb-3">الأوسمة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {sampleLeaderboard.map((row) => (
                    <tr key={row.studentId} className="hover:bg-slate-850/50">
                      <td className="py-3 pr-2 font-mono font-bold text-slate-300">#{row.rank}</td>
                      <td className="py-3 font-semibold text-white">{row.studentNameArabic}</td>
                      <td className="py-3 font-mono font-bold text-amber-400">+{row.sessionPoints}</td>
                      <td className="py-3 font-mono text-slate-300">{row.totalPoints}</td>
                      <td className="py-3 font-mono text-indigo-300">{row.starsCount} ⭐</td>
                      <td className="py-3">
                        <div className="flex items-center gap-1">
                          {row.activeBadges.length > 0 ? (
                            row.activeBadges.map((b) => (
                              <span key={b} className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/50">
                                {b}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'speed-accuracy' && (
        <Card className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-white">محرك احتساب النقاط المشترك (Speed + Accuracy Scoring Model)</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              لا تعتبر السرعة وحدها معيار الفوز في Nagah لمنع التخمين العشوائي. يختار المدرب الإستراتيجية المناسبة لكل نشاط.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { strat: 'Accuracy First', desc: 'الأولوية القصوى لصحة الحل، والسرعة كمعيار كسر تعادل فقط', iconName: 'Star', color: 'border-emerald-700 bg-emerald-950/40 text-emerald-300' },
              { strat: 'Speed First', desc: 'منافسة زمنية للأسرع شريطة اجتياز عتبة الصحة الأساسية', iconName: 'Flame', color: 'border-amber-700 bg-amber-950/40 text-amber-300' },
              { strat: 'Balanced (70/30)', desc: 'وزن 70% لجودة وصحة الكود و30% لمكافأة السرعة الزمنية', iconName: 'Scale', color: 'border-indigo-700 bg-indigo-950/40 text-indigo-300' },
              { strat: 'Custom Formula', desc: 'صيغة مخصصة يحددها المدرب وفق متطلبات التحدي البرمجي', iconName: 'Gauge', color: 'border-purple-700 bg-purple-950/40 text-purple-300' },
            ].map((s) => (
              <div key={s.strat} className={`p-4 rounded-xl border ${s.color} space-y-2`}>
                <div className="font-bold text-sm text-white">{s.strat}</div>
                <p className="text-xs opacity-85 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === 'combo-energy' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card variant="highlight" className="space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <Zap className="w-5 h-5" />
                <span>محرك سلسلة التعلم (Learning Combo Engine)</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                مكافأة الإجابات الصحيحة المتتالية لتحفيز التركيز المستمر:
              </p>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
                <div className="text-emerald-400">• 3 إجابات صحيحة متتالية ➔ Combo Active (تأثير ضوئي)</div>
                <div className="text-amber-400">• 5 إجابات صحيحة ➔ 1.5x Multiplier (مضاعف نقاط)</div>
                <div className="text-purple-400">• 10 إجابات صحيحة ➔ Combo Master Badge + 2.0x Multiplier</div>
              </div>
            </Card>

            <Card variant="highlight" className="space-y-3">
              <div className="flex items-center gap-2 text-indigo-400 font-bold">
                <Gauge className="w-5 h-5" />
                <span>مؤشر طاقة الفصل الجماعي (Class Energy Engine)</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                مقياس حماس مشترك لجميع طلاب الحصة يرتفع بالحضور والتسليمات والتعاون:
              </p>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
                <div className="text-indigo-300">• الحضور والالتزام: +20% من المقياس الأساسي</div>
                <div className="text-emerald-400">• حل الأنشطة بنجاح: +40% تسارع للطاقة</div>
                <div className="text-amber-400">• دخول طور الحماس (Fever Mode) عند بلوغ 85%+</div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'team-battle' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-rose-400" />
              <h3 className="text-base font-bold text-white">معارك الفرق الميدانية (Team Battle Engine)</h3>
            </div>
            <Badge variant="accent">Unified Gamification Core</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            يدعم تقسيم المعمل إلى فرق وتوزيع تحديات برمجية جماعية. ترتبط نقاط الفرق بنفس دفتر النقاط الموحد في PostgreSQL لضمان توافق البيانات وتجنب أي أنظمة منفصلة.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-xs font-bold text-rose-400 font-mono">TEAM 01</div>
              <div className="text-sm font-bold text-white">فريق الخوارزميات (Alpha)</div>
              <div className="text-xs text-slate-400">4 طلاب • 380 نقطة مجمعة</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-xs font-bold text-indigo-400 font-mono">TEAM 02</div>
              <div className="text-sm font-bold text-white">فريق المبتكرين (Beta)</div>
              <div className="text-xs text-slate-400">4 طلاب • 340 نقطة مجمعة</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-xs font-bold text-emerald-400 font-mono">TEAM 03</div>
              <div className="text-sm font-bold text-white">فريق الروبوتات (Gamma)</div>
              <div className="text-xs text-slate-400">4 طلاب • 310 نقطة مجمعة</div>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'badges' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badgesCatalog.map((b) => (
            <Card key={b.id} variant="elevated" className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge
                  variant={
                    b.rarity === 'LEGENDARY'
                      ? 'accent'
                      : b.rarity === 'EPIC'
                      ? 'primary'
                      : b.rarity === 'RARE'
                      ? 'success'
                      : 'neutral'
                  }
                >
                  {b.rarity}
                </Badge>
                <span className="text-xs font-bold text-amber-400 font-mono">+{b.bonusPoints} PTS</span>
              </div>
              <h3 className="text-base font-bold text-white">{b.nameArabic}</h3>
              <p className="text-xs text-slate-400">{b.descriptionArabic}</p>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'avatar-rules' && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
            <ShieldAlert className="w-5 h-5" />
            <span>المعايير الصارمة لإطارات واحتفالات الصور بالذكاء الاصطناعي (Avatar Safety Rules)</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <p>
              1. <strong>الحفاظ على الهوية:</strong> يُمنع منعًا باتًا تشويه أو تغيير ملامح وجه الطالب الحقيقية عند تطبيق مؤثرات الفوز.
            </p>
            <p>
              2. <strong>عناصر قابلة للإلغاء (Reversible):</strong> التيجان والأوسمة والنظارات وإطارات النجوم توضع كطبقات Overlay خارجية غير مدمجة في الصورة الأصلية.
            </p>
            <p>
              3. <strong>اختيارية وخاضعة لموافقة المركز:</strong> يمكن لولي الأمر أو الطالب تعطيل تأثيرات الذكاء الاصطناعي على الصورة في أي وقت.
            </p>
          </div>
        </Card>
      )}

      {/* Podium Ceremony Modal */}
      <PodiumCeremonyModal 
        isOpen={isCeremonyOpen} 
        onClose={() => setIsCeremonyOpen(false)} 
      />
    </div>
  );
};
