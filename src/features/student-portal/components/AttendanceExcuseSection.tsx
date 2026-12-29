import React, { useState } from 'react';
import { 
  UserCheck, 
  Clock, 
  AlertTriangle, 
  FileText, 
  PlusCircle, 
  CheckCircle2, 
  XCircle, 
  UploadCloud, 
  ShieldAlert, 
  Calendar,
  Filter,
  Eye,
  Check,
  ChevronDown
} from 'lucide-react';
import { AttendanceRecordItem, ExcuseRequestItem, AttendanceStatusType } from '../types/studentPortalTypes';
import { MOCK_ATTENDANCE_RECORDS, MOCK_EXCUSES } from '../data/mockStudentPortalData';
import { useToast } from '../../../core/notifications/ToastContext';

interface AttendanceExcuseSectionProps {
  studentName: string;
  studentCode: string;
  attendanceRatePercent: number;
}

export const AttendanceExcuseSection: React.FC<AttendanceExcuseSectionProps> = ({
  studentName,
  studentCode,
  attendanceRatePercent
}) => {
  const { showToast, celebrate } = useToast();
  const [attendanceList, setAttendanceList] = useState<AttendanceRecordItem[]>(MOCK_ATTENDANCE_RECORDS);
  const [excusesList, setExcusesList] = useState<ExcuseRequestItem[]>(MOCK_EXCUSES);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | AttendanceStatusType>('ALL');
  const [isSubmitExcuseOpen, setIsSubmitExcuseOpen] = useState(false);

  // Form state
  const [formCourse, setFormCourse] = useState('أساسيات علوم الحاسب ولغة بايثون');
  const [formDate, setFormDate] = useState('2026-08-29');
  const [formCategory, setFormCategory] = useState<'MEDICAL' | 'OFFICIAL' | 'FAMILY' | 'WORK' | 'OTHER'>('MEDICAL');
  const [formDetails, setFormDetails] = useState('');
  const [formFileName, setFormFileName] = useState('');

  const presentCount = attendanceList.filter(r => r.status === 'PRESENT').length;
  const lateCount = attendanceList.filter(r => r.status === 'LATE').length;
  const excusedCount = attendanceList.filter(r => r.status === 'EXCUSED').length;
  const absentCount = attendanceList.filter(r => r.status === 'ABSENT').length;

  const isWarningThreshold = attendanceRatePercent < 85;
  const isDangerThreshold = attendanceRatePercent < 75;

  const filteredRecords = attendanceList.filter(item => {
    if (selectedFilter === 'ALL') return true;
    return item.status === selectedFilter;
  });

  const handleSubmitExcuse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDetails.trim()) {
      showToast('يرجى كتابة تفاصيل وسبب العذر', 'error');
      return;
    }

    const newExcuse: ExcuseRequestItem = {
      id: `EXC-${Date.now().toString().slice(-4)}`,
      courseNameArabic: formCourse,
      lectureDateArabic: formDate,
      reasonCategory: formCategory,
      reasonDetailsArabic: formDetails,
      attachmentFileName: formFileName || 'تقرير_طبي_مرفق.pdf',
      submittedAt: 'الآن (محدث)',
      status: 'PENDING',
      adminFeedbackArabic: 'تم استلام طلبك وبانتظار مراجعة الإدارة الأكاديمية'
    };

    setExcusesList([newExcuse, ...excusesList]);
    setIsSubmitExcuseOpen(false);
    setFormDetails('');
    setFormFileName('');
    celebrate('📨 تم إرسال طلب العذر بنجاح! سيتم إشعارك فور اعتماده من الإدارة.');
  };

  return (
    <div className="space-y-6">
      
      {/* Attendance KPI & Early Warning Alert */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">نسبة الحضور التراكمية</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-2xl font-black font-mono ${
                attendanceRatePercent >= 90 ? 'text-emerald-400' : attendanceRatePercent >= 80 ? 'text-amber-400' : 'text-rose-400'
              }`}>
                {attendanceRatePercent}%
              </span>
              <span className="text-[11px] font-bold text-slate-300">
                {attendanceRatePercent >= 90 ? 'ملتزم وممتاز' : attendanceRatePercent >= 80 ? 'مقبول' : 'إنذار غياب'}
              </span>
            </div>
          </div>
          <div className={`p-3 rounded-2xl ${
            attendanceRatePercent >= 90 ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-400' : 'bg-amber-950/80 border border-amber-500/40 text-amber-400'
          }`}>
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">المحاضرات الحاضرة</span>
            <span className="text-2xl font-black font-mono text-emerald-400 mt-1 block">{presentCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/20 text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">المحاضرات المعذورة</span>
            <span className="text-2xl font-black font-mono text-indigo-400 mt-1 block">{excusedCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 text-indigo-400">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">حالات التأخير والغياب</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-mono text-amber-400">{lateCount}</span>
              <span className="text-xs text-slate-400">تأخير / <span className="text-rose-400 font-mono font-bold">{absentCount}</span> غياب</span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-amber-950/40 border border-amber-500/20 text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Early Warning Banner */}
      {isWarningThreshold ? (
        <div className="p-4 bg-rose-950/60 border border-rose-500/60 rounded-2xl text-rose-200 flex items-start gap-3 shadow-xl">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-black text-white">تنبيه الإنذار الأكاديمي المبكر لنسبة الحضور!</h4>
            <p className="text-xs text-rose-300 mt-0.5">
              نسبة حضورك تقترب من حد الحرمان (75%). يرجى الالتزام بالحضور أو تقديم أعذار رسمية معتمدة لتفادي خصم درجات المواظبة أو إيقاف استلام الشهادة.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-bold">سجل انضباطك ممتاز! نسبة الحضور تؤهلك للحصول على وسام المتدرب المثالي +150 XP.</span>
          </div>
          <button
            onClick={() => setIsSubmitExcuseOpen(true)}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow cursor-pointer flex items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>تقديم عذر رسمي</span>
          </button>
        </div>
      )}

      {/* Main Grid: Attendance Logs & Excuses Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Attendance Log Table (Col 2) */}
        <div className="lg:col-span-2 bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span>سجل الحضور التفصيلي للجلسات التدريبية</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">سجل الدخول اليومي عبر الكشك والماسح الذكي</p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'ALL', label: 'الكل' },
                { id: 'PRESENT', label: 'حاضر' },
                { id: 'LATE', label: 'متأخر' },
                { id: 'EXCUSED', label: 'معذور' },
                { id: 'ABSENT', label: 'غائب' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFilter(f.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedFilter === f.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredRecords.map((rec) => (
              <div 
                key={rec.id}
                className="p-3.5 bg-[#131c31] border border-slate-800 hover:border-slate-700 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{rec.lectureTitleArabic}</span>
                    <span className="text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                      {rec.roomNameArabic}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="text-amber-300 font-bold">{rec.dateArabic}</span>
                    <span>•</span>
                    <span>{rec.trainerNameArabic}</span>
                    {rec.checkInTime && rec.checkInTime !== '-' && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-emerald-400">وقت التسجيل: {rec.checkInTime}</span>
                      </>
                    )}
                  </div>
                  {rec.notes && (
                    <p className="text-[11px] text-indigo-300 mt-1">📌 {rec.notes}</p>
                  )}
                </div>

                <div>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-xl border ${
                    rec.status === 'PRESENT'
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                      : rec.status === 'EXCUSED'
                      ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700/60'
                      : rec.status === 'LATE'
                      ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                      : 'bg-rose-950/80 text-rose-300 border-rose-700/60'
                  }`}>
                    {rec.status === 'PRESENT' && '● حاضر'}
                    {rec.status === 'EXCUSED' && '● عذر مقبول'}
                    {rec.status === 'LATE' && '● متأخر'}
                    {rec.status === 'ABSENT' && '● غائب'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Excuses Submission & Tracker (Col 1) */}
        <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>متابعة طلبات الأعذار الطبية والرسمية</span>
            </h3>
            <button
              onClick={() => setIsSubmitExcuseOpen(true)}
              className="p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-all shadow cursor-pointer"
              title="تقديم طلب جديد"
            >
              <PlusCircle className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {excusesList.map((exc) => (
              <div 
                key={exc.id}
                className="p-3.5 bg-[#131c31] border border-slate-800 rounded-2xl space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                      {exc.reasonCategory === 'MEDICAL' ? '🏥 عذر طبي' : '🏛️ عذر رسمي'}
                    </span>
                    <h4 className="text-xs font-bold text-white mt-1">{exc.courseNameArabic}</h4>
                    <p className="text-[11px] text-slate-400">تاريخ المحاضرة: {exc.lectureDateArabic}</p>
                  </div>

                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border ${
                    exc.status === 'APPROVED'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                      : exc.status === 'PENDING'
                      ? 'bg-amber-950 text-amber-300 border-amber-700'
                      : 'bg-rose-950 text-rose-300 border-rose-700'
                  }`}>
                    {exc.status === 'APPROVED' && 'مقبول ومعتمد'}
                    {exc.status === 'PENDING' && 'قيد المراجعة'}
                    {exc.status === 'REJECTED' && 'مرفوض'}
                  </span>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/40 p-2 rounded-xl border border-slate-800/80">
                  {exc.reasonDetailsArabic}
                </p>

                {exc.attachmentFileName && (
                  <div className="flex items-center gap-1.5 text-[11px] text-indigo-300">
                    <FileText className="w-3.5 h-3.5" />
                    <span>المرفق: {exc.attachmentFileName}</span>
                  </div>
                )}

                {exc.adminFeedbackArabic && (
                  <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                    <span className="font-bold text-amber-400">رد الإدارة: </span>
                    <span>{exc.adminFeedbackArabic}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={() => setIsSubmitExcuseOpen(true)}
            className="w-full py-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>تقديم طلب عذر عن محاضرة</span>
          </button>
        </div>

      </div>

      {/* Excuse Submission Modal */}
      {isSubmitExcuseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-[#0f172a] border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-5 animate-in zoom-in-95" dir="rtl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">تقديم طلب عذر رسمي / طبي</h3>
              </div>
              <button
                onClick={() => setIsSubmitExcuseOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitExcuse} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">الدورة التدريبية</label>
                <select
                  value={formCourse}
                  onChange={(e) => setFormCourse(e.target.value)}
                  className="w-full bg-[#131c31] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-hidden focus:border-amber-500"
                >
                  <option value="أساسيات علوم الحاسب ولغة بايثون">أساسيات علوم الحاسب ولغة بايثون</option>
                  <option value="تطبيقات الذكاء الاصطناعي وهندسة الأوامر">تطبيقات الذكاء الاصطناعي وهندسة الأوامر</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">تاريخ المحاضرة</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-[#131c31] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">نوع العذر</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full bg-[#131c31] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-hidden focus:border-amber-500"
                  >
                    <option value="MEDICAL">🏥 عذر طبي (مرض / فحص)</option>
                    <option value="OFFICIAL">🏛️ عذر رسمي (امتحانات / عمل)</option>
                    <option value="FAMILY">👨‍👩‍👦 ظرف عائلي طارئ</option>
                    <option value="OTHER">📌 سبب آخر</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">شرح وتفاصيل العذر</label>
                <textarea
                  value={formDetails}
                  onChange={(e) => setFormDetails(e.target.value)}
                  placeholder="يرجى كتابة أسباب الغياب باختصار ودقة..."
                  rows={3}
                  className="w-full bg-[#131c31] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-hidden focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">إرفاق المستند / التقرير الطبي (PDF / صورة)</label>
                <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-2xl p-4 text-center bg-[#131c31] cursor-pointer transition-colors">
                  <UploadCloud className="w-8 h-8 text-amber-400 mx-auto mb-1" />
                  <span className="text-xs font-bold text-slate-300 block">انقر لرفع المستند الطبي أو اسحبه هنا</span>
                  <span className="text-[10px] text-slate-400">PDF, PNG, JPG (الحد الأقصى 10MB)</span>
                  <input
                    type="file"
                    className="hidden"
                    id="excuse-file-input"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setFormFileName(e.target.files[0].name);
                      }
                    }}
                  />
                  <label htmlFor="excuse-file-input" className="inline-block mt-2 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer">
                    اختر ملفاً
                  </label>
                  {formFileName && (
                    <div className="mt-2 text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>تم اختيار: {formFileName}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitExcuseOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-700 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl shadow cursor-pointer"
                >
                  إرسال الطلب للاعتماد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
