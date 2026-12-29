import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, RefreshCw, Award, Share2, Users, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { Group, Trainee } from '../../types';
import { SmartGroupDispatchModal } from '../homeworks/SmartGroupDispatchModal';
import { getPublicBaseUrl } from '../../utils/urlHelper';

interface NagahCupLeaderboardPanelProps {
  groups: Group[];
  trainees: Trainee[];
  canAward?: boolean;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  defaultAssignmentId?: string;
}

export const NagahCupLeaderboardPanel: React.FC<NagahCupLeaderboardPanelProps> = ({
  groups,
  trainees,
  canAward = true,
  onShowToast,
  defaultAssignmentId
}) => {
  const [selectedCupId, setSelectedCupId] = useState<string | undefined>(defaultAssignmentId);
  const [isLoading, setIsLoading] = useState(false);
  const [isAwarding, setIsAwarding] = useState(false);
  const [confirmAwardStep, setConfirmAwardStep] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);
  const [cupData, setCupData] = useState<{
    activeCup: any;
    cupsList: Array<{ id: string; title: string; gradeLevel?: string; dueDate?: string }>;
    groupStandings: any[];
    studentLeaderboard: any[];
  }>({
    activeCup: null,
    cupsList: [],
    groupStandings: [],
    studentLeaderboard: []
  });

  const loadLeaderboard = useCallback(async (assignmentId?: string) => {
    setIsLoading(true);
    try {
      const res = await api.getNagahCup(assignmentId);
      if (res && res.success) {
        setCupData({
          activeCup: res.activeCup,
          cupsList: res.cupsList || [],
          groupStandings: res.groupStandings || [],
          studentLeaderboard: res.studentLeaderboard || []
        });
      }
    } catch (err: any) {
      onShowToast?.(err?.message || 'تعذر تحميل لوحة كأس النجاح', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    loadLeaderboard(selectedCupId);
  }, [selectedCupId, loadLeaderboard]);

  const handleAwardWinners = async () => {
    if (!cupData.activeCup?.id) return;
    setIsAwarding(true);
    try {
      const topStudentIds = cupData.studentLeaderboard
        .slice(0, 3)
        .map((s) => s.traineeId)
        .filter(Boolean);
      const winningGroupId = cupData.groupStandings[0]?.groupId;

      const res = await api.awardNagahCupWinners({
        assignmentId: cupData.activeCup.id,
        topStudentIds,
        winningGroupId,
        bonusFirst: 50,
        bonusSecond: 30,
        bonusThird: 20,
        groupBonus: 15
      });
      if (res.success) {
        onShowToast?.(res.message, 'success');
        setConfirmAwardStep(false);
        loadLeaderboard(cupData.activeCup.id);
      }
    } catch (err: any) {
      onShowToast?.(err?.message || 'فشل تتويج الفائزين', 'error');
    } finally {
      setIsAwarding(false);
    }
  };

  const activeCup = cupData.activeCup;
  const shareUrl = activeCup ? `${getPublicBaseUrl()}/#student-portal?task=${activeCup.id}` : '';
  const summaryText = activeCup
    ? [
        cupData.groupStandings[0]
          ? `المركز الأول للمجموعات: ${cupData.groupStandings[0].groupName} (${cupData.groupStandings[0].cupPoints} نقطة كأس)`
          : '',
        cupData.studentLeaderboard.length > 0
          ? `أوائل الطلاب: ${cupData.studentLeaderboard
              .slice(0, 3)
              .map((s, idx) => `${idx + 1}. ${s.traineeName} (${s.score}/${s.maxScore})`)
              .join(' · ')}`
          : ''
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5 shadow-xs" dir="rtl">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>بطولة بين المجموعات</span>
            {activeCup?.gradeLevel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{activeCup.gradeLevel}</span>
              </>
            )}
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>{activeCup ? activeCup.title : 'لوحة ترتيب كأس النجاح بين المجموعات'}</span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cupData.cupsList.length > 1 && (
            <select
              value={activeCup?.id || ''}
              onChange={(e) => setSelectedCupId(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              {cupData.cupsList.map((cup) => (
                <option key={cup.id} value={cup.id}>
                  {cup.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => loadLeaderboard(activeCup?.id)}
            disabled={isLoading}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث النتائج</span>
          </button>

          {activeCup && (
            <button
              type="button"
              onClick={() => setIsDispatchOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>نشر للمجموعات والأهالي</span>
            </button>
          )}
        </div>
      </div>

      {!activeCup ? (
        <div className="py-10 text-center space-y-2 text-slate-500 dark:text-slate-400">
          <Trophy className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            لا توجد بطولة كأس النجاح منشورة حالياً
          </p>
          <p className="text-xs">
            أنشئ مسابقة متعددة المجموعات من نموذج إنشاء التحدي أعلاه لتظهر النتائج التلقائية لكل مجموعة هنا.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Group Standings Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-500" />
                <span>ترتيب المجموعات المتنافسة ({cupData.groupStandings.length})</span>
              </h4>
              {activeCup.dueDate && (
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  ينتهي التحدي: {new Date(activeCup.dueDate).toLocaleDateString('ar-EG')}
                </span>
              )}
            </div>

            {cupData.groupStandings.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                بانتظار مشاركة الطلاب من المجموعات المستهدفة.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="p-3">المركز</th>
                      <th className="p-3">المجموعة</th>
                      <th className="p-3">المشاركون</th>
                      <th className="p-3">نسبة المشاركة</th>
                      <th className="p-3">متوسط الدرجات</th>
                      <th className="p-3">نقاط الكأس</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {cupData.groupStandings.map((g) => (
                      <tr
                        key={g.groupId}
                        className={g.rank === 1 ? 'bg-amber-50/70 dark:bg-amber-500/10' : ''}
                      >
                        <td className="p-3 font-black tabular-nums text-slate-900 dark:text-white">
                          #{g.rank}
                        </td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">
                          {g.groupName}
                        </td>
                        <td className="p-3 tabular-nums text-slate-700 dark:text-slate-300">
                          {g.participantsCount} / {g.enrolledCount}
                        </td>
                        <td className="p-3 tabular-nums text-slate-700 dark:text-slate-300">
                          {g.participationRate}%
                        </td>
                        <td className="p-3 tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                          {g.avgPercentage}%
                        </td>
                        <td className="p-3 tabular-nums font-black text-amber-700 dark:text-amber-300">
                          {g.cupPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Individual Top Scorers + Award Action */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                أوائل الطلاب في البطولة ({cupData.studentLeaderboard.length})
              </h4>
              {cupData.studentLeaderboard.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  لم يرسل أي طالب إجابته بعد.
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 max-h-60 overflow-y-auto">
                  {cupData.studentLeaderboard.slice(0, 10).map((s) => (
                    <div
                      key={s.submissionId}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-black text-amber-600 dark:text-amber-400 tabular-nums w-6">
                          #{s.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {s.traineeName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {s.groupName}
                          </div>
                        </div>
                      </div>
                      <div className="text-left tabular-nums font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {s.score} / {s.maxScore} ({s.percentage}%)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {canAward && (
              <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>تتويج الأبطال والمجموعة الفائزة</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  يمنح المركز الأول 50 نقطة، الثاني 30 نقطة، الثالث 20 نقطة، و15 نقطة لكل طالب في المجموعة المتصدرة مع إرسال إشعار شرفي.
                </p>
                {!confirmAwardStep ? (
                  <button
                    type="button"
                    disabled={cupData.studentLeaderboard.length === 0 || isAwarding}
                    onClick={() => setConfirmAwardStep(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
                  >
                    صرف نقاط التميز وتتويج الأوائل
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isAwarding}
                      onClick={handleAwardWinners}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isAwarding ? 'جاري التنفيذ...' : 'تأكيد التتويج'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAwardStep(false)}
                      className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeCup && (
        <SmartGroupDispatchModal
          isOpen={isDispatchOpen}
          onClose={() => setIsDispatchOpen(false)}
          title={activeCup.title}
          subtitle={activeCup.gradeLevel || activeCup.courseName}
          description={summaryText || activeCup.description}
          dueDate={activeCup.dueDate}
          typeLabel="كأس النجاح"
          shareUrl={shareUrl}
          groups={groups}
          trainees={trainees}
          initialSelectedGroupIds={activeCup.targetGroupIds || []}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
