import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Phone,
  Award,
  CheckCircle,
  Clock,
  BookOpen,
  Star,
  Calendar,
  Send,
  RefreshCw,
  FileText,
  Trophy,
  AlertCircle
} from 'lucide-react';
import { Trainee } from '../../types';

interface TrainerStudentProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainerId: string;
  trainerName?: string;
  trainee: Trainee | null;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const getTrainerAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token')
      : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const formatEgyptWhatsAppNumber = (phone?: string): string => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) return `2${digits}`;
  if (digits.startsWith('20')) return digits;
  return digits;
};

export const TrainerStudentProfileModal: React.FC<TrainerStudentProfileModalProps> = ({
  isOpen,
  onClose,
  trainerId,
  trainerName,
  trainee,
  onShowToast
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'attendance' | 'exams' | 'homeworks' | 'points'>('attendance');
  const [profileData, setProfileData] = useState<{
    trainee: any;
    attendance: any[];
    points: any[];
    exams: any[];
    homeworks: any[];
    certificates: any[];
    badges: any[];
  } | null>(null);

  useEffect(() => {
    if (!isOpen || !trainee || !trainerId) return;
    let cancelled = false;
    const loadProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/trainer-portal/student-profile/${encodeURIComponent(trainerId)}/${encodeURIComponent(trainee.id)}`,
          { headers: getTrainerAuthHeaders() }
        );
        const data = await res.json();
        if (!cancelled) {
          if (res.ok && data.success) {
            setProfileData(data);
          } else {
            setError(data.error || 'تعذر تحميل ملف الطالب');
          }
        }
      } catch (e: any) {
        if (!cancelled) {
          setError('تعذر الاتصال بالخادم لتحميل بيانات الطالب');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [isOpen, trainee?.id, trainerId]);

  if (!isOpen || !trainee) return null;

  const student = profileData?.trainee || trainee;
  const attendanceList = profileData?.attendance || [];
  const examList = profileData?.exams || [];
  const homeworkList = profileData?.homeworks || [];
  const pointsList = profileData?.points || [];
  const badgesList = profileData?.badges || [];
  const certificatesList = profileData?.certificates || [];

  const totalAtt = attendanceList.length;
  const presentAtt = attendanceList.filter(a => a.status === 'present' || a.status === 'late').length;
  const absentAtt = attendanceList.filter(a => a.status === 'absent').length;
  const attendanceRate = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 100;

  const avgExamScore =
    examList.length > 0
      ? Math.round(
          examList.reduce((acc, ex) => {
            const pct = ex.percentage ?? (ex.totalMarks ? (Number(ex.score || 0) / Number(ex.totalMarks)) * 100 : Number(ex.score || 0));
            return acc + Number(pct || 0);
          }, 0) / examList.length
        )
      : null;

  const totalPoints = Number(student.totalPoints ?? student.points ?? 0);

  const handleSendWhatsAppReport = () => {
    const waNumber = formatEgyptWhatsAppNumber(student.parentPhone || student.phone);
    const lines = [
      `📊 *تقرير مستوى المتدرب الأكاديمي - مركز النجاح*`,
      `👤 الطالب: *${student.fullName}* (${student.code || '-'})`,
      `📚 الدورة / المجموعة: ${student.courseName || '-'} - ${student.groupName || '-'}`,
      `👨‍🏫 المحاضر: ${trainerName || 'المدرب المختص'}`,
      ``,
      `✅ نسبة الحضور: *${attendanceRate}%* (حضر ${presentAtt} من ${totalAtt}، غياب: ${absentAtt})`,
      `📝 الاختبارات: ${examList.length > 0 ? `*${avgExamScore}%* متوسط (${examList.length} اختبار)` : 'لم تُسجل اختبارات بعد'}`,
      `📘 الواجبات المسلمة: *${homeworkList.length}* واجب`,
      `⭐ رصيد النقاط والتميز: *${totalPoints} نقطة*`,
      ``,
      `مع خالص التمنيات بدوام التوفيق والتفوق 🌟`
    ];
    const message = lines.join('\n');
    const url = waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    if (onShowToast) {
      onShowToast('تم تجهيز تقرير الطالب للواتساب بنجاح 📲', 'success');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-indigo-50/70 via-white to-slate-50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
              {student.fullName?.charAt(0) || <User className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">{student.fullName}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono font-bold text-[11px] border border-amber-300 dark:border-amber-500/30">
                  {student.code}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {student.courseName || 'الدورة التدريبية'} • {student.groupName || 'المجموعة'}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                {student.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-indigo-500" />
                    طالب: {student.phone}
                  </span>
                )}
                {student.parentPhone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-500" />
                    ولي الأمر: {student.parentPhone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={handleSendWhatsAppReport}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>تقرير واتساب سريع</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          {loading ? (
            <div className="py-16 text-center space-y-3 text-slate-500 dark:text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-500" />
              <p className="text-xs font-bold">جاري تحميل السجل الأكاديمي للطالب...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {/* Academic KPI Grid (Zero financial fields) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">نسبة الحضور</span>
                  <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">{attendanceRate}%</div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">{presentAtt} حضور / {absentAtt} غياب</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30">
                  <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 block">متوسط الاختبارات</span>
                  <div className="text-xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1">
                    {avgExamScore !== null ? `${avgExamScore}%` : '--'}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">{examList.length} اختبار مسجل</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-500/30">
                  <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300 block">الواجبات المسلمة</span>
                  <div className="text-xl font-black font-mono text-purple-600 dark:text-purple-400 mt-1">{homeworkList.length}</div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    تم تقييم {homeworkList.filter(h => h.status === 'graded' || h.status === 'reviewed').length}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30">
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block">النقاط والشارات</span>
                  <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">{totalPoints} ⭐</div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {badgesList.length} شارة • {certificatesList.length} شهادة
                  </span>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
                {[
                  { id: 'attendance', label: `سجل الحضور (${attendanceList.length})`, icon: Calendar },
                  { id: 'exams', label: `الاختبارات والدرجات (${examList.length})`, icon: Award },
                  { id: 'homeworks', label: `الواجبات (${homeworkList.length})`, icon: BookOpen },
                  { id: 'points', label: `النقاط والشارات (${pointsList.length})`, icon: Trophy }
                ].map(tab => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-indigo-600 text-white shadow'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Attendance */}
              {activeTab === 'attendance' && (
                <div className="space-y-2">
                  {attendanceList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">لا توجد سجلات حضور مسجلة لهذا الطالب بعد.</div>
                  ) : (
                    attendanceList.map((rec, idx) => (
                      <div key={rec.id || idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{rec.date}</span>
                          {rec.notes && <span className="text-slate-500 dark:text-slate-400">— {rec.notes}</span>}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                            rec.status === 'present'
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : rec.status === 'late'
                              ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : rec.status === 'excused'
                              ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                              : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {rec.status === 'present' ? 'حاضر' : rec.status === 'late' ? 'متأخر' : rec.status === 'excused' ? 'معذور' : 'غائب'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Exams */}
              {activeTab === 'exams' && (
                <div className="space-y-2">
                  {examList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">لا توجد نتائج اختبارات مسجلة لهذا الطالب بعد.</div>
                  ) : (
                    examList.map((ex, idx) => (
                      <div key={ex.id || idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-slate-100">{ex.examTitle || 'اختبار تدريبي'}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                            {ex.submittedAt ? new Date(ex.submittedAt).toLocaleDateString('ar-EG') : ''}
                          </div>
                        </div>
                        <div className="text-left">
                          <span className="px-3 py-1 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono font-black">
                            {ex.score ?? 0}{ex.totalMarks ? ` / ${ex.totalMarks}` : ''}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: Homeworks */}
              {activeTab === 'homeworks' && (
                <div className="space-y-2.5">
                  {homeworkList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">لم يقم الطالب بتسليم واجبات بعد.</div>
                  ) : (
                    homeworkList.map((hw, idx) => (
                      <div key={hw.id || idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-indigo-500" />
                            {hw.taskTitle || hw.title || 'واجب عملي'}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold text-[11px]">
                            {hw.status === 'graded' || hw.status === 'reviewed' ? `الدرجة: ${hw.grade ?? 0}/100` : 'قيد المراجعة'}
                          </span>
                        </div>
                        {(hw.trainerFeedback || hw.generalFeedback) && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">{hw.trainerFeedback || hw.generalFeedback}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 4: Points & Badges */}
              {activeTab === 'points' && (
                <div className="space-y-4">
                  {(badgesList.length > 0 || certificatesList.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                      {badgesList.map((b, i) => (
                        <span key={b.id || i} className="px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1">
                          <Star className="w-3.5 h-3.5" />
                          {b.title || b.name || 'شارة تميز'}
                        </span>
                      ))}
                      {certificatesList.map((c, i) => (
                        <span key={c.id || i} className="px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {c.title || 'شهادة إتمام'}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="space-y-2">
                    {pointsList.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-500">لا توجد حركات نقاط مسجلة مؤخراً.</div>
                    ) : (
                      pointsList.slice(0, 50).map((pt, idx) => (
                        <div key={pt.id || idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-slate-800 dark:text-slate-200">{pt.reason || 'تقييم ومشاركة'}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {pt.createdAt ? new Date(pt.createdAt).toLocaleString('ar-EG') : ''}
                            </div>
                          </div>
                          <span className={`font-mono font-black px-2.5 py-0.5 rounded-lg ${Number(pt.points) >= 0 ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'}`}>
                            {Number(pt.points) >= 0 ? `+${pt.points}` : pt.points}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
