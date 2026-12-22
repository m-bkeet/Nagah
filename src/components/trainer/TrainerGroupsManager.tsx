import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Edit3,
  ArrowRightLeft,
  X,
  CheckCircle,
  Clock,
  MapPin,
  MessageCircle,
  FileText,
  Phone,
  BookOpen,
  RefreshCw,
  Save,
  UserCheck,
  UserPlus,
  DollarSign,
  Plus
} from 'lucide-react';
import { Trainer, Group, Course, Trainee, Payment } from '../../types';
import { formatTimeAMPM } from '../../utils/timeFormat';
import { TrainerAddStudentModal } from './TrainerAddStudentModal';
import { getTraineeMonthlyLedger, formatShortArabicMonthName } from '../../utils/paymentUtils';

interface TrainerGroupsManagerProps {
  trainer: Trainer;
  groups: Group[];
  courses: Course[];
  trainees: Trainee[];
  payments?: Payment[];
  collectorMode?: boolean;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshData: () => void;
  onOpenStudentProfile?: (trainee: Trainee) => void;
  onOpenAddStudent?: (defaultGroupId?: string) => void;
  onOpenAddGroup?: () => void;
  onCollectSubscription?: (trainee: Trainee) => void;
}

const getTrainerAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const TrainerGroupsManager: React.FC<TrainerGroupsManagerProps> = ({
  trainer,
  groups,
  courses,
  trainees,
  payments = [],
  collectorMode = false,
  onShowToast,
  onRefreshData,
  onOpenStudentProfile,
  onOpenAddStudent,
  onOpenAddGroup,
  onCollectSubscription
}) => {
  const [isLocalAddStudentOpen, setIsLocalAddStudentOpen] = useState(false);
  // Filter trainer groups (collectorMode shows all branch-scoped groups)
  const trainerGroups = useMemo(
    () =>
      collectorMode
        ? groups
        : groups.filter(
            g =>
              g.trainerId === trainer.id ||
              (Array.isArray(g.trainerIds) && g.trainerIds.includes(trainer.id)) ||
              courses.some(c => c.id === g.courseId && c.trainerId === trainer.id)
          ),
    [groups, trainer.id, courses, collectorMode]
  );

  const [selectedGroupId, setSelectedGroupId] = useState<string>(trainerGroups[0]?.id || groups[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');

  // Group Editing State
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [editingGroupData, setEditingGroupData] = useState<{
    id: string;
    roomName: string;
    whatsappGroupLink: string;
    notes: string;
  } | null>(null);
  const [isSavingGroup, setIsSavingGroup] = useState(false);

  // Student Transfer State
  const [transferringStudent, setTransferringStudent] = useState<Trainee | null>(null);
  const [targetGroupId, setTargetGroupId] = useState<string>('');
  const [transferReason, setTransferReason] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  const activeGroup = groups.find(g => g.id === selectedGroupId) || trainerGroups[0];
  const activeCourse = courses.find(c => c.id === activeGroup?.courseId);

  // Trainees in selected group
  const groupTrainees = trainees.filter(t => t.groupId === activeGroup?.id);
  const filteredTrainees = groupTrainees.filter(t =>
    t.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.phone?.includes(searchQuery)
  );

  // Target groups available for transfer (same course or taught by trainer)
  const availableTargetGroups = groups.filter(g =>
    g.id !== activeGroup?.id &&
    (g.courseId === activeGroup?.courseId ||
      g.trainerId === trainer.id ||
      (Array.isArray(g.trainerIds) && g.trainerIds.includes(trainer.id)))
  );

  // Open Edit Group Modal
  const handleOpenEditGroup = (g: Group) => {
    setEditingGroupData({
      id: g.id,
      roomName: g.roomName || g.hallName || '',
      whatsappGroupLink: g.whatsappGroupLink || '',
      notes: g.notes || ''
    });
    setIsEditingGroup(true);
  };

  // Save Group Edit
  const handleSaveGroupEdit = async () => {
    if (!editingGroupData) return;
    setIsSavingGroup(true);
    try {
      const res = await fetch('/api/trainer-portal/update-group-info', {
        method: 'POST',
        headers: getTrainerAuthHeaders(),
        body: JSON.stringify({
          trainerId: trainer.id,
          groupId: editingGroupData.id,
          roomName: editingGroupData.roomName,
          hallName: editingGroupData.roomName,
          whatsappGroupLink: editingGroupData.whatsappGroupLink,
          notes: editingGroupData.notes
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onShowToast(' تم تحديث بيانات القاعة والواتساب للمجموعة بنجاح!', 'success');
        setIsEditingGroup(false);
        onRefreshData();
      } else {
        onShowToast(data.error || 'فشل تحديث بيانات المجموعة', 'error');
      }
    } catch (err) {
      onShowToast('فشل الاتصال بالخادم لتحديث المجموعة', 'error');
    } finally {
      setIsSavingGroup(false);
    }
  };

  // Quick WhatsApp Group Summary
  const handleSendGroupWhatsAppSummary = () => {
    if (!activeGroup) return;
    const summaryLines = [
      `📋 *ملخص مجموعة: ${activeGroup.name}*`,
      `📚 الدورة: ${activeCourse?.name || 'الدورة التدريبية'}`,
      `👨‍🏫 المدرب: ${trainer.name}`,
      `👥 عدد الطلاب: ${groupTrainees.length}`,
      ``,
      ...groupTrainees.slice(0, 30).map((st, idx) => `${idx + 1}. ${st.fullName} (${st.code || '-'}) — ⭐ ${st.totalPoints || 0} نقطة`),
      groupTrainees.length > 30 ? `...و ${groupTrainees.length - 30} طلاب آخرين` : ''
    ].filter(Boolean);
    window.open(`https://wa.me/?text=${encodeURIComponent(summaryLines.join('\n'))}`, '_blank');
    onShowToast('تم تجهيز ملخص المجموعة لإرساله عبر واتساب 📲', 'success');
  };

  // Handle Student Transfer
  const handleTransferStudent = async () => {
    if (!transferringStudent || !targetGroupId) {
      onShowToast('يرجى اختيار المجموعة الهدف للنقل إليها', 'error');
      return;
    }

    const targetGroup = groups.find(g => g.id === targetGroupId);
    if (!targetGroup) return;

    setIsTransferring(true);
    try {
      const res = await fetch('/api/trainer-portal/transfer-student', {
        method: 'POST',
        headers: getTrainerAuthHeaders(),
        body: JSON.stringify({
          trainerId: trainer.id,
          traineeId: transferringStudent.id,
          targetGroupId: targetGroup.id,
          reason: transferReason.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onShowToast(` تم نقل الطالب ${transferringStudent.fullName} إلى ${targetGroup.name} بنجاح!`, 'success');
        setTransferringStudent(null);
        setTargetGroupId('');
        setTransferReason('');
        onRefreshData();
      } else {
        onShowToast(data.error || 'فشل نقل الطالب', 'error');
      }
    } catch (err: any) {
      onShowToast('تعذر نقل الطالب، يرجى إعادة المحاولة', 'error');
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header & Stats Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm dark:shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-600/30 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {collectorMode ? 'كشوف المجموعات والتحصيل المالي' : 'إدارة المجموعات المخصصة والطلاب'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {collectorMode
                ? 'استعراض طلاب المجموعات ضمن نطاقك ومتابعة الأشهر المتأخرة والتحصيل الفوري.'
                : 'عرض مجموعاتك التدريبية، تعديل القاعة والواتساب، ونقل الطلاب بين المجموعات المتاحة للدورة.'}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2.5 text-xs">
          {!collectorMode && onOpenAddGroup && (
            <button
              type="button"
              onClick={onOpenAddGroup}
              className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>+ فتح مجموعة على دورة قائمة</span>
            </button>
          )}
          <div className="px-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center shadow-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px]">مجموعاتك النشطة</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-mono font-black text-sm tabular-nums">{trainerGroups.length} مجموعة</span>
          </div>
          <div className="px-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center shadow-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px]">إجمالي الطلاب</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-mono font-black text-sm tabular-nums">{trainees.length} طالب</span>
          </div>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Groups List Cards */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 px-1">المجموعات التدريبية المتاحة ({trainerGroups.length}):</h3>

          {trainerGroups.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-slate-500 dark:text-slate-400 text-xs font-bold space-y-3">
              <p>لا توجد مجموعات مسندة لك حالياً.</p>
              {!collectorMode && onOpenAddGroup && (
                <button
                  type="button"
                  onClick={onOpenAddGroup}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة مجموعة جديدة الآن</span>
                </button>
              )}
            </div>
          ) : (
            trainerGroups.map(g => {
              const crs = courses.find(c => c.id === g.courseId);
              const gTraineesCount = trainees.filter(t => t.groupId === g.id).length;
              const isSelected = g.id === activeGroup?.id;

              return (
                <div
                  key={g.id}
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                    isSelected
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-500 shadow-md shadow-indigo-600/10 scale-[1.01]'
                      : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-black text-sm text-slate-900 dark:text-white">{g.name}</h4>
                    <span className="text-[11px] font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                      {gTraineesCount} طالب
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 font-bold">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {crs?.name || 'الدورة التدريبية'}
                        {(crs as any)?.track === 'arabic' || /-A$/i.test(crs?.code || '') ? ' · منهج عربي' : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px]">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{g.days?.join('، ') || 'أيام المحاضرات'} ({formatTimeAMPM(g.startTime || '16:00')} - {formatTimeAMPM(g.endTime || '18:00')})</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px]">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>القاعة/المعمل: {g.roomName || g.hallName || 'معمل الحاسب الرئيسي'}</span>
                    </div>

                    {Array.isArray(g.trainerNames) && g.trainerNames.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">المدربون:</span>
                        {g.trainerNames.map((tName, tIdx) => (
                          <span
                            key={`${g.id}-co-${tIdx}`}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30"
                          >
                            {tName}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {!collectorMode && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      {g.whatsappGroupLink ? (
                        <a
                          href={g.whatsappGroupLink}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>جروب الواتساب</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">لا يوجد رابط واتساب</span>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditGroup(g);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3 text-amber-500 dark:text-amber-300" />
                        <span>تعديل</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Column 2 & 3: Selected Group Roster & Student Transfer Controls */}
        <div className="lg:col-span-2 space-y-4">
          {activeGroup ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm dark:shadow-xl space-y-4">
              {/* Active Group Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900 dark:text-white">{activeGroup.name}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-bold border border-emerald-200 dark:border-emerald-500/30">
                      {filteredTrainees.length} طالب مسجل
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    دورة: <span className="text-indigo-600 dark:text-indigo-300 font-bold">{activeCourse?.name}</span> | المعمل: {activeGroup.roomName || activeGroup.hallName || 'المعمل الرئيسي'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:w-44">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="بحث عن طالب..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-8 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  {!collectorMode && (
                    <>
                      <button
                        onClick={() => {
                          if (onOpenAddStudent) {
                            onOpenAddStudent(activeGroup.id);
                          } else {
                            setIsLocalAddStudentOpen(true);
                          }
                        }}
                        className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                        title="إضافة طالب جديد وتوليد كود رسمي له داخل هذه المجموعة"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>+ إضافة طالب</span>
                      </button>
                      <button
                        onClick={handleSendGroupWhatsAppSummary}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                        title="إرسال ملخص المجموعة على واتساب"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>تقرير واتساب</span>
                      </button>
                      <button
                        onClick={() => handleOpenEditGroup(activeGroup)}
                        className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-600/30 hover:bg-indigo-100 dark:hover:bg-indigo-600 text-indigo-700 dark:text-indigo-200 hover:text-indigo-900 dark:hover:text-white rounded-xl text-xs font-bold border border-indigo-200 dark:border-indigo-500/40 flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل القاعة</span>
                      </button>
                      {isLocalAddStudentOpen && (
                        <TrainerAddStudentModal
                          isOpen={isLocalAddStudentOpen}
                          onClose={() => setIsLocalAddStudentOpen(false)}
                          trainer={trainer}
                          groups={trainerGroups}
                          defaultGroupId={activeGroup?.id}
                          onStudentAdded={() => onRefreshData()}
                          onShowToast={onShowToast}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Roster Table / List */}
              {filteredTrainees.length === 0 ? (
                <div className="py-12 text-center text-slate-400 dark:text-slate-500 space-y-2">
                  <Users className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">لا يوجد طلاب مطابقون للبحث في هذه المجموعة.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredTrainees.map(st => {
                    const ledger = getTraineeMonthlyLedger(st, { courses, groups, payments });
                    const unpaidShort = ledger.arrearsMonthKeys.map(formatShortArabicMonthName).join(' + ');

                    return (
                    <div
                      key={st.id}
                      className="bg-slate-50/90 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-black text-sm shrink-0">
                          {st.fullName?.slice(0, 1)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">{st.fullName}</h4>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                              {st.code}
                            </span>
                            {ledger.isExempt ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                                معفى 🎓
                              </span>
                            ) : ledger.totalArrears > 0 ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                متأخر ({unpaidShort}) — {ledger.totalArrears} ج.م ⚠️
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                مسدد حتى {ledger.nextPaymentDueDate || '-'} ✅
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                            {st.phone && <span>الهاتف: <span className="font-mono text-slate-700 dark:text-slate-200">{st.phone}</span></span>}
                            {st.parentPhone && <span>ولي الأمر: <span className="font-mono text-slate-700 dark:text-slate-200">{st.parentPhone}</span></span>}
                          </div>
                        </div>
                      </div>

                      {/* Profile & Transfer Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {onCollectSubscription && (
                          <button
                            type="button"
                            onClick={() => onCollectSubscription(st)}
                            className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white text-xs font-bold border border-emerald-200 dark:border-emerald-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            title="تحصيل اشتراك الطالب وإصدار وصل رسمي"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>تحصيل 💰</span>
                          </button>
                        )}
                        {!collectorMode && onOpenStudentProfile && (
                          <button
                            type="button"
                            onClick={() => onOpenStudentProfile(st)}
                            className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white text-xs font-bold border border-indigo-200 dark:border-indigo-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            title="عرض ملف الطالب الأكاديمي الكامل"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>ملف الطالب</span>
                          </button>
                        )}
                        {!collectorMode && (
                          <button
                            onClick={() => {
                              setTransferringStudent(st);
                              setTargetGroupId(availableTargetGroups[0]?.id || '');
                            }}
                            className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/20 hover:bg-amber-500 text-amber-700 dark:text-amber-200 hover:text-white dark:hover:text-slate-950 text-xs font-bold border border-amber-200 dark:border-amber-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            title="نقل أو تبديل الطالب إلى مجموعة أخرى نفس الدورة"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>نقل إلى مجموعة أخرى</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center text-slate-500 dark:text-slate-400 text-xs font-bold">
              يرجى اختيار مجموعة من القائمة على اليمين لاستعراض طلابها.
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: EDIT GROUP DETAILS */}
      {isEditingGroup && editingGroupData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-indigo-500/30 rounded-3xl shadow-2xl max-w-md w-full p-6 text-slate-900 dark:text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>تعديل معلومات القاعة ورابط الواتساب</span>
              </h3>
              <button
                onClick={() => setIsEditingGroup(false)}
                className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1">اسم القاعة / المعمل:</label>
                <input
                  type="text"
                  placeholder="مثال: معمل البرمجة الحسابية 2"
                  value={editingGroupData.roomName}
                  onChange={(e) => setEditingGroupData({ ...editingGroupData, roomName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1">رابط جروب الواتساب:</label>
                <input
                  type="url"
                  placeholder="https://chat.whatsapp.com/..."
                  value={editingGroupData.whatsappGroupLink}
                  onChange={(e) => setEditingGroupData({ ...editingGroupData, whatsappGroupLink: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1">ملاحظات أو تنويهات المجموعة:</label>
                <textarea
                  rows={2}
                  placeholder="مثال: يرجى حضور الطلاب مع أجهزة اللابتوب الشخصية يوم الأربعاء..."
                  value={editingGroupData.notes}
                  onChange={(e) => setEditingGroupData({ ...editingGroupData, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none shadow-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsEditingGroup(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveGroupEdit}
                disabled={isSavingGroup}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 cursor-pointer"
              >
                {isSavingGroup ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: TRANSFER STUDENT */}
      {transferringStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-3xl shadow-2xl max-w-md w-full p-6 text-slate-900 dark:text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>نقل / تبديل الطالب إلى مجموعة جديدة</span>
              </h3>
              <button
                onClick={() => setTransferringStudent(null)}
                className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <div>الطالب: <span className="font-bold text-amber-600 dark:text-amber-300">{transferringStudent.fullName}</span> ({transferringStudent.code})</div>
              <div className="text-slate-500 dark:text-slate-400">المجموعة الحالية: <span className="font-semibold text-slate-700 dark:text-slate-200">{activeGroup?.name}</span></div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-amber-700 dark:text-amber-300 font-bold mb-1">اختيار المجموعة المستهدفة للنقل *</label>
                {availableTargetGroups.length === 0 ? (
                  <p className="text-xs text-rose-500 font-bold">لا توجد مجموعات أخرى متاحة لنفس الدورة التدريبية.</p>
                ) : (
                  <select
                    value={targetGroupId}
                    onChange={(e) => setTargetGroupId(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-amber-300 dark:border-amber-500/50 rounded-xl px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 focus:outline-none shadow-xs"
                  >
                    {availableTargetGroups.map(g => (
                      <option key={g.id} value={g.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                        {g.name} - ({g.days?.join('، ') || 'مواعيد حرة'})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1">سبب النقل / ملاحظات (اختياري):</label>
                <input
                  type="text"
                  placeholder="مثال: تغيير مواعيد الدروس المدرسية للطالب..."
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 shadow-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setTransferringStudent(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleTransferStudent}
                disabled={isTransferring || availableTargetGroups.length === 0}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isTransferring ? 'جاري النقل...' : 'تأكيد النقل المباشر'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
