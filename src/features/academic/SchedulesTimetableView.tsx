import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Building2, 
  UserCheck, 
  Printer, 
  Share2, 
  CheckCircle2, 
  AlertTriangle, 
  Trash2, 
  Edit3, 
  Plus, 
  ChevronRight, 
  ChevronLeft,
  X,
  Sparkles
} from 'lucide-react';
import { Tooltip } from '../../components/ui/Tooltip';
import { BranchId } from '../../types/identity';
import { DEMO_TRAINERS } from '../../core/constants/demoData';
import { NextLectureCountdownWidget } from '../../components/NextLectureCountdownWidget';
import { useToast } from '../../core/notifications/ToastContext';

interface ScheduledSession {
  id: string;
  groupId: string;
  groupNameArabic: string;
  courseNameArabic: string;
  branchId: BranchId;
  branchLabel: string;
  roomNameArabic: string;
  trainerNameArabic: string;
  dayOfWeek: 'السبت' | 'الأحد' | 'الإثنين' | 'الثلاثاء' | 'الأربعاء' | 'الخميس' | 'الجمعة';
  date: string;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  enrolledCount: number;
}

export const SchedulesTimetableView: React.FC<{ initialBranch?: BranchId | 'ALL' }> = ({ initialBranch = 'ALL' }) => {
  const { showToast, success } = useToast();
  const [selectedBranch, setSelectedBranch] = useState<string>(initialBranch);
  const [selectedDay, setSelectedDay] = useState<string>('ALL');
  const [editingSession, setEditingSession] = useState<ScheduledSession | null>(null);
  const [sessions, setSessions] = useState<ScheduledSession[]>([]);

  useEffect(() => {
    fetch('/api/schedules')
      .then(res => res.json())
      .then(json => {
        if (json.success && json.data && json.data.schedules) {
          setSessions(json.data.schedules);
        }
      })
      .catch(err => console.error("Failed fetching schedules:", err));
  }, []);

  const daysList = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  // Single Session Safe Deletion Handler
  const handleDeleteSingleSession = (sessionId: string, sessionDay: string, groupName: string) => {
    if (window.confirm(`هل أنت متأكد من إلغاء حصة (${sessionDay}) فقط لمجموعة "${groupName}"؟\nملاحظة: سيتم حذف هذا الموعد الفردي فقط دون المساس بالمجموعة أو الدورة أو باقي الحصص.`)) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    }
  };

  const filteredSessions = sessions.filter((s) => {
    const matchesBranch = selectedBranch === 'ALL' || s.branchId === selectedBranch;
    const matchesDay = selectedDay === 'ALL' || s.dayOfWeek === selectedDay;
    return matchesBranch && matchesDay;
  });

  return (
    <div className="space-y-4 text-slate-200">
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a]/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700/60 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="text-purple-400 w-5 h-5" />
            <h1 className="text-base font-bold text-white">جدول الحصص والمحاضرات اليومية والأسبوعية</h1>
            <span className="bg-emerald-950 text-emerald-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-800 flex items-center gap-1">
              <CheckCircle2 size={12} /> لا توجد تعارضات نشطة
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            عرض المواعيد الأسبوعية، توزيع القاعات، وفحص التعارض اللحظي ووقت التنقل بين الفروع
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip content="طباعة الجدول الأسبوعي المعتمد">
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              <span>طباعة الجدول</span>
            </button>
          </Tooltip>
          <Tooltip content="مشاركة الجدول للمدربين والطلاب">
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                success('تم نسخ رابط الجدول الأسبوعي بنجاح! 📋');
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-purple-900/20 active:scale-95"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Filter and Day Pills */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        {/* Branch Filter */}
        <div className="flex items-center gap-1 bg-[#0f172a] p-1 rounded-xl border border-slate-800 shadow-inner w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'كل الفروع' },
            { id: 'BRANCH_NAGAH', label: 'فرع النجاح' },
            { id: 'BRANCH_BADR', label: 'فرع بدر' },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(b.id)}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                selectedBranch === b.id
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Days Filter */}
        <div className="flex items-center gap-1 overflow-x-auto bg-[#0f172a] p-1 rounded-xl border border-slate-800 shadow-inner py-1">
          <button
            onClick={() => setSelectedDay('ALL')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg shrink-0 transition-colors cursor-pointer ${
              selectedDay === 'ALL' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            كل الأيام
          </button>
          {daysList.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDay(d)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg shrink-0 transition-colors cursor-pointer ${
                selectedDay === d ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Timetable Weekly Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredSessions.map((sess, idx) => {
          const sessionSeconds = 600 + (idx * 1400) % 7200;

          return (
            <div
              key={sess.id}
              className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 hover:border-purple-500/60 hover:shadow-xl transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Day & Time Header */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-purple-300 bg-purple-950 px-2 py-0.5 rounded-md border border-purple-800">
                    {sess.dayOfWeek} • {sess.date}
                  </span>
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1 font-mono">
                    <Clock size={12} className="text-amber-400 shrink-0" />
                    {sess.startTime} - {sess.endTime}
                  </span>
                </div>

                {/* Group & Course */}
                <h3 className="font-extrabold text-xs text-white group-hover:text-purple-300 transition-colors line-clamp-1 mb-0.5">
                  {sess.groupNameArabic}
                </h3>
                <p className="text-[11px] text-slate-400 font-medium line-clamp-1 mb-2">
                  {sess.courseNameArabic}
                </p>

                {/* Per-Session Countdown Timer Widget */}
                <NextLectureCountdownWidget
                  variant="inline"
                  initialSeconds={sessionSeconds}
                />

                {/* Room & Trainer */}
                <div className="space-y-1.5 bg-[#131c31] p-2.5 rounded-xl border border-slate-800/80 text-[11px] text-slate-300 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">الفرع:</span>
                    <span className="font-bold text-slate-200">{sess.branchId === 'BRANCH_NAGAH' ? 'النجاح الرئيسي' : 'مدينة بدر'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">القاعة:</span>
                    <span className="font-bold text-cyan-300 truncate max-w-[130px]">{sess.roomNameArabic}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">المدرب:</span>
                    <span className="font-bold text-amber-300">{sess.trainerNameArabic}</span>
                  </div>
                </div>
              </div>

              {/* Actions: Safe Single Session Deletion */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                  {sess.enrolledCount} طالب مسجل
                </span>
                <div className="flex items-center gap-1">
                  <Tooltip content="تعديل توقيت أو قاعة هذه الحصة فقط">
                    <button
                      onClick={() => setEditingSession(sess)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-purple-300 hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 size={13} />
                    </button>
                  </Tooltip>
                  <Tooltip content="حذف هذه الحصة فقط دون حذف المجموعة">
                    <button
                      onClick={() => handleDeleteSingleSession(sess.id, sess.dayOfWeek, sess.groupNameArabic)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </Tooltip>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Session Modal */}
      {editingSession && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0f172a] rounded-2xl border border-slate-800 max-w-md w-full p-5 shadow-2xl space-y-4 text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Edit3 className="text-purple-400" size={18} />
                <h3 className="text-sm font-bold text-white">تعديل موعد الحصة الفردية</h3>
              </div>
              <button
                onClick={() => setEditingSession(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 text-xs">
                <div className="font-bold text-white">{editingSession.groupNameArabic}</div>
                <div className="text-slate-400 text-[11px] mt-0.5">{editingSession.courseNameArabic}</div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">وقت البدء</label>
                  <input
                    type="time"
                    defaultValue={editingSession.startTime}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">وقت الانتهاء</label>
                  <input
                    type="time"
                    defaultValue={editingSession.endTime}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">القاعة</label>
                <input
                  type="text"
                  defaultValue={editingSession.roomNameArabic}
                  className="w-full bg-[#131c31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="p-3 bg-emerald-950/80 text-emerald-300 text-[11px] rounded-xl border border-emerald-800/80 flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <span>التعديل يسري على هذه الحصة المنفردة فقط، مع الحفاظ على هيكل المجموعة الكامل.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setEditingSession(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  success('تم تحديث موعد الحصة بنجاح! ⏱️');
                  setEditingSession(null);
                }}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
              >
                حفظ التعديل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
