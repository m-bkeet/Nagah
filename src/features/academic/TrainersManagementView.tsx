import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Plus, 
  Search, 
  Building2, 
  Clock, 
  Star, 
  Phone, 
  MessageSquare, 
  Calendar,
  CheckCircle2,
  X,
  Award,
  ChevronRight,
  GraduationCap
} from 'lucide-react';
import { Tooltip } from '../../components/ui/Tooltip';
import { DEMO_TRAINERS } from '../../core/constants/demoData';
import { useToast } from '../../core/notifications/ToastContext';

export const TrainersManagementView: React.FC = () => {
  const { showToast, success, celebrate } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<string>('ALL');
  const [trainers, setTrainers] = useState(DEMO_TRAINERS);

  useEffect(() => {
    fetch('/api/trainers')
      .then(r => r.json())
      .then(res => {
        if (res.success && res.data?.trainers && res.data.trainers.length > 0) {
          const mapped = res.data.trainers.map((t: any) => ({
            id: t.legacyId || t.id,
            nameArabic: t.nameArabic,
            specializationArabic: t.specializationArabic || 'مدرب معتمد',
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            branchId: 'BRANCH_NAGAH',
            experienceYears: 5,
            ratingAverage: 4.9,
            activeGroupsCount: 3,
            totalStudentsTaught: 77,
            responseTimeMinutes: 3,
            todaySchedule: []
          }));
          setTrainers(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTrainerName, setNewTrainerName] = useState('');
  const [newTrainerSpec, setNewTrainerSpec] = useState('مدرب بايثون وذكاء اصطناعي');
  const [newTrainerPhone, setNewTrainerPhone] = useState('010' + Math.floor(10000000 + Math.random() * 90000000));
  const [selectedTrainerForSchedule, setSelectedTrainerForSchedule] = useState<typeof DEMO_TRAINERS[0] | null>(null);

  const filteredTrainers = trainers.filter((t) => {
    const matchesSearch = t.nameArabic.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.specializationArabic.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBranch = selectedBranch === 'ALL' || t.branchId === selectedBranch;
    return matchesSearch && matchesBranch;
  });

  const handleAddTrainer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrainerName.trim()) return;
    const newEntry = {
      id: 'trainer_' + Date.now(),
      nameArabic: newTrainerName.trim(),
      specializationArabic: newTrainerSpec,
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      branchId: (selectedBranch === 'ALL' ? 'BRANCH_NAGAH' : selectedBranch) as any,
      experienceYears: 4,
      ratingAverage: 4.9,
      activeGroupsCount: 3,
      totalStudentsTaught: 36,
      responseTimeMinutes: 5,
      todaySchedule: [
        {
          id: 'sch_' + Date.now(),
          courseNameArabic: 'دورة تدريبية جديدة',
          groupNameArabic: 'مجموعة جديدة',
          timeLabelArabic: '16:00 - 18:00',
          roomArabic: 'معمل الحاسب 1',
          branchId: 'BRANCH_NAGAH' as any,
          status: 'UPCOMING' as const,
          studentsCount: 12,
        }
      ]
    };
    setTrainers(prev => [newEntry, ...prev]);
    setIsAddModalOpen(false);
    setNewTrainerName('');
    celebrate(`تم إضافة وتوثيق المدرب (${newEntry.nameArabic}) بنجاح! 👨‍🏫✨`);
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="text-violet-700 w-5 h-5" />
            <h1 className="text-base font-bold text-slate-900">دليل الكادر التدريبي والمشرفين</h1>
            <span className="bg-violet-50 text-violet-700 text-xs font-bold px-2 py-0.5 rounded-md border border-violet-100">
              {DEMO_TRAINERS.length} مدرب معتمد
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            متابعة المجموعات النشطة، تقييم الأداء، وجداول الحصص اليومية بالفرعين
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip content="إضافة مدرب أو مشرف تدريب جديد">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-3 py-1.5 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={15} />
              <span>+ إضافة مدرب</span>
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث بالاسم أو التخصص (مثلاً: برمجة، بايثون)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-violet-500 shadow-2xs"
          />
        </div>

        {/* Branch Filter */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
          {[
            { id: 'ALL', label: 'كل الفروع' },
            { id: 'BRANCH_NAGAH', label: 'فرع النجاح' },
            { id: 'BRANCH_BADR', label: 'فرع بدر' },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(b.id)}
              className={`flex-1 py-1 text-xs font-semibold rounded-md transition-colors ${
                selectedBranch === b.id
                  ? 'bg-violet-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Trainers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredTrainers.map((t) => (
          <div
            key={t.id}
            className="bg-white rounded-xl border border-slate-200 p-4 hover:border-violet-300 hover:shadow-sm transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={t.avatarUrl}
                    alt={t.nameArabic}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h3 className="font-bold text-xs text-slate-900">{t.nameArabic}</h3>
                    <p className="text-[11px] text-violet-700 font-semibold">{t.specializationArabic}</p>
                  </div>
                </div>
                <span className="flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                  <Star size={12} className="fill-amber-500 text-amber-500" />
                  {t.ratingAverage}
                </span>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs mb-3">
                <div>
                  <span className="text-slate-400 text-[10px] block">المجموعات النشطة</span>
                  <span className="font-bold text-slate-800">{t.activeGroupsCount} مجموعات</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">الطلاب المتدربين</span>
                  <span className="font-bold text-slate-800">{t.totalStudentsTaught} طالب</span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">الفرع المعتمد:</span>
                  <span className="font-semibold text-slate-800">
                    {t.branchId === 'BRANCH_NAGAH' ? 'فرع النجاح الرئيسي' : 'فرع مدينة بدر'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">سنوات الخبرة:</span>
                  <span className="font-semibold text-slate-800">{t.experienceYears} سنوات</span>
                </div>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <a
                  href="https://wa.me/201012345678"
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1"
                >
                  <MessageSquare size={13} />
                  <span>واتساب</span>
                </a>
              </div>

              <button
                onClick={() => setSelectedTrainerForSchedule(t)}
                className="text-xs text-violet-700 font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>الجدول والحصص ({t.todaySchedule.length})</span>
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Trainer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-violet-700" />
                <span>إضافة مدرب جديد للمركز</span>
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTrainer} className="space-y-3.5 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم المدرب ثلاثي</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: م. عمر طارق عبد الرحمن"
                  value={newTrainerName}
                  onChange={(e) => setNewTrainerName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:border-violet-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">التخصص والمسار التدريبي</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: مدرب بايثون وذكاء اصطناعي"
                  value={newTrainerSpec}
                  onChange={(e) => setNewTrainerSpec(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:border-violet-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف والواتساب</label>
                <input
                  type="text"
                  required
                  placeholder="010XXXXXXXX"
                  value={newTrainerPhone}
                  onChange={(e) => setNewTrainerPhone(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:border-violet-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  حفظ واعتماد المدرب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Trainer Schedule Modal */}
      {selectedTrainerForSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <img src={selectedTrainerForSchedule.avatarUrl} alt="" className="w-9 h-9 rounded-xl object-cover" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{selectedTrainerForSchedule.nameArabic}</h3>
                  <p className="text-[11px] text-slate-500">{selectedTrainerForSchedule.specializationArabic}</p>
                </div>
              </div>
              <button onClick={() => setSelectedTrainerForSchedule(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-violet-700" />
                <span>جدول الحصص المعتمد بالمعامل</span>
              </h4>
              {selectedTrainerForSchedule.todaySchedule.map((s, idx) => (
                <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800">{s.groupNameArabic}</span>
                    <p className="text-[11px] text-slate-500">{s.roomArabic} • {s.courseNameArabic}</p>
                  </div>
                  <span className="font-mono font-bold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg border border-violet-100">
                    {s.timeLabelArabic}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-4 mt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedTrainerForSchedule(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
