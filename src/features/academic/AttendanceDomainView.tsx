import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  QrCode, 
  Search, 
  Filter, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  MessageSquare, 
  Award,
  Sparkles,
  Building2,
  Printer
} from 'lucide-react';
import { Tooltip } from '../../components/ui/Tooltip';
import { BranchId } from '../../types/identity';
import { useToast } from '../../core/notifications/ToastContext';

interface AttendanceRecord {
  studentId: string;
  studentCode: string;
  nameArabic: string;
  groupNameArabic: string;
  branchLabel: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  checkInTime?: string;
  pointsAwarded: number;
  parentPhone: string;
}

export const AttendanceDomainView: React.FC<{ initialBranch?: BranchId | 'ALL'; onLaunchKiosk?: () => void }> = ({ initialBranch = 'ALL', onLaunchKiosk }) => {
  const { showToast, success, celebrate } = useToast();
  const [selectedBranch, setSelectedBranch] = useState<string>(initialBranch);
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    fetch('/api/attendance')
      .then(res => res.json())
      .then(json => {
        if (json.success && json.data && json.data.attendance && json.data.attendance.length > 0) {
          const mapped: AttendanceRecord[] = json.data.attendance.map((a: any) => ({
            studentId: a.studentId || 'STU-001',
            studentCode: a.studentCode || 'A001',
            nameArabic: a.studentName || 'طالب',
            groupNameArabic: a.groupName || 'المجموعة الدراسية',
            branchLabel: 'فرع النجاح الرئيسي',
            status: a.status || 'PRESENT',
            checkInTime: '16:00',
            pointsAwarded: 10,
            parentPhone: '01000000000',
          }));
          setRecords(mapped);
        }
      })
      .catch(err => console.error("Failed fetching attendance:", err));
  }, []);

  const updateStatus = (studentCode: string, newStatus: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED') => {
    setRecords((prev) =>
      prev.map((r) =>
        r.studentCode === studentCode
          ? {
              ...r,
              status: newStatus,
              checkInTime: newStatus === 'PRESENT' || newStatus === 'LATE' ? (r.checkInTime || '16:00') : undefined,
              pointsAwarded: newStatus === 'PRESENT' ? 10 : newStatus === 'LATE' ? 5 : 0,
            }
          : r
      )
    );
  };

  const presentCount = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const attendanceRate = Math.round((presentCount / records.length) * 100);

  return (
    <div className="space-y-4 text-slate-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a]/90 backdrop-blur-md p-4 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <UserCheck className="text-purple-400 w-5 h-5" />
            <h1 className="text-base font-bold text-white">سجل الحضور والغياب الذكي</h1>
            <span className="bg-emerald-950 text-emerald-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-800">
              نسبة الحضور اليوم: {attendanceRate}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onLaunchKiosk && (
            <Tooltip content="فتح كشك تسجيل الحضور الإلكتروني الذكي للطلاب">
              <button
                onClick={onLaunchKiosk}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-purple-900/30 transition-all cursor-pointer active:scale-95"
              >
                <QrCode size={15} />
                <span>فتح كشك الحضور الإلكتروني</span>
              </button>
            </Tooltip>
          )}
          {!onLaunchKiosk && (
            <Tooltip content="محاكاة مسح كود QR أو بطاقة الطالب">
              <button
                onClick={() => success('تم تفعيل قارئ الـ QR والباركود الذكي لتسجيل الحضور فوراً ⚡')}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-purple-900/30 transition-all cursor-pointer active:scale-95"
              >
                <QrCode size={15} />
                <span>مسح QR الحضور</span>
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Filter and Search */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث بكود الطالب أو الاسم..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0f172a] border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 shadow-inner"
          />
        </div>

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

        <div className="flex items-center justify-end">
          <span className="text-xs font-medium text-slate-400">
            تاريخ اليوم: <strong className="text-amber-400 font-bold">{new Date().toLocaleDateString('ar-EG')}</strong>
          </span>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-[#0f172a] rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs text-slate-300">
            <thead className="bg-[#131c31] border-b border-slate-800 text-slate-300 font-bold">
              <tr>
                <th className="p-3">كود الطالب</th>
                <th className="p-3">اسم الطالب</th>
                <th className="p-3">المجموعة والفرع</th>
                <th className="p-3">وقت الحضور</th>
                <th className="p-3 text-center">حالة الحضور</th>
                <th className="p-3 text-center">نقاط الانضباط</th>
                <th className="p-3 text-center">إجراءات وإشعار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {records.map((r) => (
                <tr key={r.studentCode} className="hover:bg-[#131c31]/80 transition-colors">
                  <td className="p-3 font-mono font-bold text-amber-400">{r.studentCode}</td>
                  <td className="p-3 font-extrabold text-white">{r.nameArabic}</td>
                  <td className="p-3 text-slate-300">
                    <div>{r.groupNameArabic}</div>
                    <span className="text-[10px] text-slate-400">{r.branchLabel}</span>
                  </td>
                  <td className="p-3 text-slate-300 font-mono">
                    {r.checkInTime ? `${r.checkInTime} م` : '—'}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => updateStatus(r.studentCode, 'PRESENT')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          r.status === 'PRESENT'
                            ? 'bg-emerald-600 text-white shadow-md'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        حاضر
                      </button>
                      <button
                        onClick={() => updateStatus(r.studentCode, 'LATE')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          r.status === 'LATE'
                            ? 'bg-amber-600 text-white shadow-md'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        متأخر
                      </button>
                      <button
                        onClick={() => updateStatus(r.studentCode, 'ABSENT')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          r.status === 'ABSENT'
                            ? 'bg-rose-600 text-white shadow-md'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        غائب
                      </button>
                      <button
                        onClick={() => updateStatus(r.studentCode, 'EXCUSED')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          r.status === 'EXCUSED'
                            ? 'bg-sky-600 text-white shadow-md'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        معذور
                      </button>
                    </div>
                  </td>
                  <td className="p-3 text-center font-bold text-purple-300">
                    {r.pointsAwarded > 0 ? `+${r.pointsAwarded} XP` : '0'}
                  </td>
                  <td className="p-3 text-center">
                    {r.status === 'ABSENT' && (
                      <a
                        href={`https://wa.me/20${r.parentPhone.replace(/^0/, '')}?text=${encodeURIComponent(`تحية طيبة من منصة النجاح للتدريب والاستشارات: نود إحاطتكم بغياب الطالب ${r.nameArabic} (${r.studentCode}) عن حصة اليوم.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900 rounded-lg text-[11px] font-bold transition-all"
                      >
                        <MessageSquare size={12} />
                        <span>إشعار واتساب</span>
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
