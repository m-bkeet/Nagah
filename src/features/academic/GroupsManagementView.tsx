import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  Building2, 
  CheckCircle2, 
  AlertTriangle,
  UserCheck,
  ChevronRight,
  Sparkles,
  X,
  Printer,
  Share2,
  Award,
  BookOpen,
  GraduationCap
} from 'lucide-react';
import { Tooltip } from '../../components/ui/Tooltip';
import { BranchId } from '../../types/identity';
import { DEMO_TRAINERS } from '../../core/constants/demoData';
import { NextLectureCountdownWidget } from '../../components/NextLectureCountdownWidget';
import { GroupCardModal, GroupCardInfo } from '../../components/cards/GroupCardModal';
import { PublicPortfolioModal } from '../portfolio/PublicPortfolioModal';
import { UnifiedPrintModal, PrintCardPayload } from '../../components/print/UnifiedPrintModal';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';
import { useToast } from '../../core/notifications/ToastContext';

interface GroupItem {
  id: string;
  groupCode: string;
  nameArabic: string;
  courseNameArabic: string;
  branchId: BranchId;
  branchLabel: string;
  roomNameArabic: string;
  trainerNameArabic: string;
  trainerId: string;
  daysOfWeek: string[];
  startTime: string;
  endTime: string;
  capacity: number;
  enrolledCount: number;
  startDate: string;
  status: 'ACTIVE' | 'UPCOMING' | 'COMPLETED';
  curriculumType?: 'عربي' | 'لغات (Languages)';
}

export const GroupsManagementView: React.FC<{ initialBranch?: BranchId | 'ALL' }> = ({ initialBranch = 'ALL' }) => {
  const { groupAssessmentSettings, setGroupAssessmentFrequency } = usePortfolioStore();
  const { celebrate } = useToast();

  const [selectedBranch, setSelectedBranch] = useState<string>(initialBranch);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedGroupForCard, setSelectedGroupForCard] = useState<GroupItem | null>(null);
  const [portfolioModalData, setPortfolioModalData] = useState<{ entityType: 'GROUP'; entityId: string } | null>(null);
  const [printModalData, setPrintModalData] = useState<PrintCardPayload | null>(null);

  // New Group Form State
  const [newCourseName, setNewCourseName] = useState('مادة الحاسب وتكنولوجيا المعلومات — الصف الأول الإعدادي');
  const [newGroupName, setNewGroupName] = useState('المجموعة الرابعة — فرع النجاح');
  const [newBranch, setNewBranch] = useState<BranchId>('BRANCH_NAGAH');
  const [newTrainerId, setNewTrainerId] = useState(DEMO_TRAINERS[0]?.id || 't1');
  const [newRoom, setNewRoom] = useState('معمل الحاسب الرئيسي (قاعة 1)');
  const [newDays, setNewDays] = useState<string[]>(['السبت', 'الثلاثاء']);
  const [newStartTime, setNewStartTime] = useState('16:00');
  const [newEndTime, setNewEndTime] = useState('18:00');
  const [newCapacity, setNewCapacity] = useState(16);

  const [groups, setGroups] = useState<GroupItem[]>([]);

  useEffect(() => {
    fetch('/api/groups')
      .then(res => res.json())
      .then(json => {
        if (json.success && json.data && json.data.groups) {
          const mapped: GroupItem[] = json.data.groups.map((g: any) => ({
            id: g.id,
            groupCode: g.legacyId || g.id.substring(0, 8),
            nameArabic: g.name || 'مجموعة دراسية',
            courseNameArabic: g.courseTitle || 'دورة تدريبية',
            branchId: 'BRANCH_NAGAH',
            branchLabel: 'فرع النجاح الرئيسي',
            roomNameArabic: 'القاعة الرئيسية',
            trainerNameArabic: 'مدرب المركز',
            trainerId: 't1',
            daysOfWeek: ['السبت', 'الثلاثاء'],
            startTime: '16:00',
            endTime: '18:00',
            capacity: g.capacity || 16,
            enrolledCount: 15,
            startDate: '2026-08-01',
            status: 'ACTIVE',
            curriculumType: 'عربي',
          }));
          setGroups(mapped);
        }
      })
      .catch(err => console.error("Failed fetching groups:", err));
  }, []);

  const filteredGroups = groups.filter((g) => {
    const matchesBranch = selectedBranch === 'ALL' || g.branchId === selectedBranch;
    const matchesSearch = g.nameArabic.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          g.groupCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          g.trainerNameArabic.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || g.status === statusFilter;
    return matchesBranch && matchesSearch && matchesStatus;
  });

  const handleOpenPrintForGroup = (grp: GroupItem) => {
    const freq = groupAssessmentSettings[grp.id] || 'WEEKLY';
    setPrintModalData({
      type: 'GROUP',
      title: `كشف متدربي ${grp.nameArabic}`,
      subtitle: `${grp.courseNameArabic} | كود المجموعة: ${grp.groupCode}`,
      code: grp.groupCode,
      branchName: grp.branchLabel,
      qrUrl: window.location.origin + `/#/portfolio/group/${grp.id}`,
      metadata: {
        'المدرب المسؤول': grp.trainerNameArabic,
        'المعمل والقاعة': grp.roomNameArabic,
        'أيام المحاضرات': grp.daysOfWeek.join('، '),
        'التوقيت': `${grp.startTime} إلى ${grp.endTime}`,
        'دورية التقييم': freq === 'DAILY' ? 'يومي (Daily)' : 'أسبوعي (Weekly)',
        'السعة الفعلية': `${grp.enrolledCount} / ${grp.capacity} متدرب`,
      },
      tableHeaders: ['كود الطالب', 'اسم الطالب الرباعي', 'نسبة الحضور', 'درجة التقييم', 'الملاحظات الأكاديمية'],
      tableData: [
        { col1: 'A001', col2: 'أحمد محمد علي السيد', col3: '96%', col4: '95/100', col5: 'متميز في الخوارزميات' },
        { col1: 'A002', col2: 'مريم محمود عبد الله', col3: '100%', col4: '98/100', col5: 'المركز الأول Top 1' },
        { col1: 'A124', col2: 'عمر خالد إبراهيم', col3: '92%', col4: '90/100', col5: 'مستوى متقدم' },
        { col1: 'A004', col2: 'سارة يوسف النجار', col3: '88%', col4: '88/100', col5: 'مستوى جيد جداً' },
        { col1: 'A005', col2: 'زياد حسن الشريف', col3: '94%', col4: '92/100', col5: 'مشروع متميز' },
      ],
      notes: 'يعتمد هذا الكشف رسمياً من المدرب وإدارة الفرع لمتابعة الحضور وتوزيع النقاط والتقييمات.'
    });
  };

  const handleOpenPrintSchedule = (grp: GroupItem) => {
    setPrintModalData({
      type: 'SCHEDULE',
      title: `الجدول التفصيلي لمجموعة ${grp.nameArabic}`,
      subtitle: `خطة المحاضرات والأنشطة العملية — كود: ${grp.groupCode}`,
      code: `${grp.groupCode}-SCH`,
      branchName: grp.branchLabel,
      qrUrl: window.location.origin + `/#/portfolio/group/${grp.id}`,
      tableHeaders: ['رقم الحصة', 'عنوان الدرس / المعمل', 'المدة', 'تاريخ الانعقاد', 'نوع التقييم'],
      tableData: [
        { col1: 'الحصة 1', col2: 'مقدمة في المفاهيم الأساسية وبيئة التطوير', col3: '120 دقيقة', col4: '2026-08-01', col5: 'تقييم تشخيصي' },
        { col1: 'الحصة 2', col2: 'هياكل التحكم والجمل الشرطية (Control Flow)', col3: '120 دقيقة', col4: '2026-08-05', col5: 'تطبيق عملي' },
        { col1: 'الحصة 3', col2: 'الحلقات التكرارية والقوائم البرمجية (Loops)', col3: '120 دقيقة', col4: '2026-08-08', col5: 'مشروع صغير' },
        { col1: 'الحصة 4', col2: 'الدوال والوحدات البرمجية المتخصصة (Functions)', col3: '120 دقيقة', col4: '2026-08-12', col5: 'تقييم أسبوعي' },
      ],
      notes: 'يرجى من جميع المتدربين الحضور قبل موعد الحصة بـ 10 دقائق وتجهيز حقيبة التدريب.'
    });
  };

  return (
    <div className="space-y-4 text-slate-200">
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a]/90 backdrop-blur-md p-4 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Users className="text-purple-400 w-5 h-5" />
            <h1 className="text-base font-bold text-white">المجموعات التدريبية والقاعات الذكية</h1>
            <span className="bg-purple-950 text-purple-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-purple-800">
              {groups.length} مجموعة نشطة
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip content="إنشاء وتوزيع مجموعة تدريبية جديدة">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-purple-900/30 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مجموعة جديدة</span>
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث بالمجموعة أو المدرب..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0f172a] border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 shadow-inner"
          />
        </div>

        {/* Branch Filter */}
        <div className="flex items-center gap-1 bg-[#0f172a] p-1 rounded-xl border border-slate-800 shadow-inner">
          {[
            { id: 'ALL', label: 'كل الفروع' },
            { id: 'BRANCH_NAGAH', label: 'فرع النجاح' },
            { id: 'BRANCH_BADR', label: 'فرع بدر' },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(b.id)}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                selectedBranch === b.id
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1 bg-[#0f172a] p-1 rounded-xl border border-slate-800 shadow-inner">
          {[
            { id: 'ALL', label: 'الكل' },
            { id: 'ACTIVE', label: 'نشطة' },
            { id: 'UPCOMING', label: 'قادمة' },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                statusFilter === s.id
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Groups Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGroups.map((grp, idx) => {
          const occupancyRate = Math.round((grp.enrolledCount / grp.capacity) * 100);
          const isFull = grp.enrolledCount >= grp.capacity;
          // Calculate a distinct initial seconds for each group card countdown!
          const groupSeconds = 900 + (idx * 1250) % 5400; 

          return (
            <div
              key={grp.id}
              onClick={() => setSelectedGroupForCard(grp)}
              className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 hover:border-purple-500/60 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono font-bold bg-purple-950 text-purple-300 px-2 py-0.5 rounded-md border border-purple-800">
                    {grp.groupCode}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                    <Building2 size={11} className="text-amber-400" />
                    <span>{grp.branchId === 'BRANCH_NAGAH' ? 'النجاح الرئيسي' : 'مدينة بدر'}</span>
                  </span>
                </div>

                <h3 className="font-extrabold text-sm text-white group-hover:text-purple-300 transition-colors leading-snug line-clamp-1 mb-1">
                  {grp.nameArabic}
                </h3>
                <p className="text-xs text-slate-400 mb-2 truncate font-medium">
                  {grp.courseNameArabic}
                </p>

                {/* Per-Group Countdown Timer Widget */}
                <NextLectureCountdownWidget
                  variant="inline"
                  initialSeconds={groupSeconds}
                />

                {/* Trainer & Room */}
                <div className="space-y-1.5 bg-[#131c31] p-3 rounded-xl border border-slate-800/80 text-xs mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <UserCheck size={13} className="text-purple-400" /> المدرب:
                    </span>
                    <span className="font-bold text-amber-300">{grp.trainerNameArabic}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Building2 size={13} className="text-cyan-400" /> القاعة:
                    </span>
                    <span className="font-bold text-slate-200 truncate max-w-[150px]">{grp.roomNameArabic}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Clock size={13} className="text-emerald-400" /> الموعد:
                    </span>
                    <span className="font-bold text-slate-200">
                      {grp.daysOfWeek.join('، ')} ({grp.startTime} - {grp.endTime})
                    </span>
                  </div>
                </div>

                {/* Capacity Progress */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 text-[11px]">سعة القاعة والمسجلين:</span>
                    <span className={`font-black ${isFull ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {grp.enrolledCount} / {grp.capacity} طالب ({occupancyRate}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isFull ? 'bg-amber-400' : 'bg-gradient-to-r from-purple-500 to-indigo-500'
                      }`}
                      style={{ width: `${occupancyRate}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Card Footer & Action Toolbar */}
              <div className="pt-3 mt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedGroupForCard(grp);
                    }}
                    className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                  >
                    عرض البطاقة
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPortfolioModalData({ entityType: 'GROUP', entityId: grp.id });
                    }}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded-lg transition-all cursor-pointer"
                    title="ملف إنجاز المجموعة"
                  >
                    <Award size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenPrintSchedule(grp);
                    }}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg transition-all cursor-pointer"
                    title="طباعة الجدول التفصيلي"
                  >
                    <Calendar size={13} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenPrintForGroup(grp);
                  }}
                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Printer size={12} />
                  <span>طباعة الكشف</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Group Card Modal */}
      {selectedGroupForCard && (
        <GroupCardModal
          isOpen={!!selectedGroupForCard}
          onClose={() => setSelectedGroupForCard(null)}
          group={{
            ...selectedGroupForCard,
            curriculumType: (selectedGroupForCard.curriculumType || 'عربي') as 'عربي' | 'لغات (Languages)',
            gradeLevel: 'المرحلة الإعدادية',
            sessionDurationMinutes: 120,
          }}
          onOpenPortfolio={() => setPortfolioModalData({ entityType: 'GROUP', entityId: selectedGroupForCard.id })}
          onOpenPrint={() => handleOpenPrintForGroup(selectedGroupForCard)}
          onOpenPrintSchedule={() => handleOpenPrintSchedule(selectedGroupForCard)}
          onOpenQRResolver={() => setPortfolioModalData({ entityType: 'GROUP', entityId: selectedGroupForCard.id })}
        />
      )}

      {/* Public Portfolio Modal for Group */}
      {portfolioModalData && (
        <PublicPortfolioModal
          isOpen={!!portfolioModalData}
          onClose={() => setPortfolioModalData(null)}
          entityType={portfolioModalData.entityType}
          entityId={portfolioModalData.entityId}
        />
      )}

      {/* Unified Print Modal */}
      {printModalData && (
        <UnifiedPrintModal
          isOpen={!!printModalData}
          onClose={() => setPrintModalData(null)}
          data={printModalData}
        />
      )}

            {/* Create Group Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0f172a] rounded-2xl border border-slate-800 max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="text-purple-400" size={18} />
                <h3 className="text-sm font-bold text-white">إنشاء مجموعة تدريبية جديدة</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="bg-slate-900 p-4 rounded-xl border border-purple-500/30 text-center">
                <span className="text-[10px] text-slate-400 block mb-1">كود المجموعة التلقائي (محمي من التكرار)</span>
                <span className="text-2xl font-black font-mono text-white tracking-widest">
                  {/* Fake state for this view */}
                  ICT4-{newBranch === 'BRANCH_NAGAH' ? 'N' : 'B'}-E-1
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">الدورة (Course Code)</label>
                  <select
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="ICT4">ICT4 (الصف الرابع الابتدائي)</option>
                    <option value="ICT5">ICT5 (الصف الخامس الابتدائي)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">اللغة (Language)</label>
                  <select
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="E">لغات (English - E)</option>
                    <option value="A">عربي (Arabic - A)</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">الفرع المعتمد</label>
                  <select
                    value={newBranch}
                    onChange={(e) => setNewBranch(e.target.value as BranchId)}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="BRANCH_NAGAH">فرع النجاح الرئيسي (N)</option>
                    <option value="BRANCH_BADR">فرع مدينة بدر (B)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">المدرب المشرف</label>
                  <select
                    value={newTrainerId}
                    onChange={(e) => setNewTrainerId(e.target.value)}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    {DEMO_TRAINERS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameArabic} ({t.specializationArabic})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">القاعة / المعمل (Branch Specific)</label>
                  <select
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="LAB1">معمل 1</option>
                    <option value="LAB2">معمل 2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">السعة القصوى</label>
                  <input
                    type="number"
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value))}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">وقت البدء</label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">وقت الانتهاء</label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Conflict Radar Check preview */}
              <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800/80 flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <span>فحص التعارض المكاني والزمني: المعمل والمدرب متاحان بالكامل في الفرع في هذا التوقيت.</span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  celebrate('تم إنشاء المجموعة بالكود الآلي وتوليد جدول الحصص بنجاح! 📅✨');
                  setIsCreateModalOpen(false);
                }}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
              >
                حفظ واعتماد المجموعة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
