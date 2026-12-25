import React, { useEffect, useState } from 'react';
import {
  X,
  Award,
  Star,
  Trophy,
  CheckCircle2,
  BookOpen,
  FileCheck2,
  FolderGit2,
  CalendarCheck,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { listLocalSavedSubmissions, openMaterialWithFreeLocalApp } from '../../services/nagahLocalWorkspace';

interface StudentPortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: any;
  attendanceRecords?: any[];
  grades?: any[];
  homeworks?: any[];
  certificates?: any[];
  practiceAttempts?: any[];
  centerName?: string;
}

export const StudentPortfolioModal: React.FC<StudentPortfolioModalProps> = ({
  isOpen,
  onClose,
  student,
  attendanceRecords = [],
  grades = [],
  homeworks = [],
  certificates = [],
  practiceAttempts = [],
  centerName = 'منصة النجاح للتدريب والاستشارات'
}) => {
  const [serverSubmissions, setServerSubmissions] = useState<any[]>([]);
  const localSubmissions = listLocalSavedSubmissions(student?.code || student?.studentCode);

  useEffect(() => {
    if (!isOpen || !student?.code) return;
    const token =
      localStorage.getItem('nagah_student_portal_token') ||
      localStorage.getItem('nagah_auth_token') ||
      '';
    fetch(`/api/lab/submissions?studentCode=${encodeURIComponent(student.code)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.submissions)) {
          setServerSubmissions(res.submissions);
        }
      })
      .catch(() => {});
  }, [isOpen, student?.code]);

  if (!isOpen || !student) return null;

  const mergedSubmissions = [...localSubmissions];
  for (const s of serverSubmissions) {
    if (!mergedSubmissions.some((l) => l.idempotencyKey === s.idempotencyKey)) {
      mergedSubmissions.push(s);
    }
  }

  const stars = Number(student.stats?.stars ?? Math.floor((Number(student.totalPoints || student.points || 0)) / 50));
  const rank = student.stats?.rank || 1;
  const totalPeers = student.stats?.totalPeers || 1;
  const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;

  return (
    <div className="fixed inset-0 z-[1050] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Branded Header */}
        <div className="px-6 py-5 bg-gradient-to-l from-slate-900 via-indigo-950 to-emerald-950 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl border-2 border-amber-400/70 bg-slate-800 overflow-hidden flex items-center justify-center shrink-0 shadow-lg">
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.fullName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-black text-amber-300">{String(student.fullName || 'ط').charAt(0)}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black truncate">{student.fullName}</h2>
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 font-mono text-xs font-black">
                  {student.code || student.studentCode}
                </span>
                {student.isSandboxTest && (
                  <span className="px-2 py-0.5 rounded-lg bg-rose-500/25 border border-rose-400 text-rose-200 text-[10px] font-black">
                    Test Sandbox
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {student.courseName || 'الدورة التدريبية'} · {student.groupName || 'المجموعة'} · {centerName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            aria-label="إغلاق ملف الإنجاز"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Core Real Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span>النجوم والنقاط</span>
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                ⭐ {stars} <span className="text-xs text-slate-500 font-bold">({student.totalPoints || student.points || 0} نقطة)</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <Trophy className="w-4 h-4" />
                <span>الترتيب الفعلي</span>
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                #{rank} <span className="text-xs text-slate-500 font-bold">من {totalPeers}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CalendarCheck className="w-4 h-4" />
                <span>أيام الحضور</span>
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                {presentCount} <span className="text-xs text-slate-500 font-bold">/ {attendanceRecords.length || presentCount}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                <FolderGit2 className="w-4 h-4" />
                <span>ملفات المعمل المسلّمة</span>
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                {mergedSubmissions.length}
              </div>
            </div>
          </div>

          {/* Grades & Exams */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-indigo-600" />
                  <span>الاختبارات والتقييمات المسجلة ({grades.length + practiceAttempts.length})</span>
                </h3>
              </div>
              {grades.length === 0 && practiceAttempts.length === 0 ? (
                <p className="text-xs text-slate-500">لا توجد اختبارات أو تدريبات مسجلة لهذا الطالب بعد.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {grades.map((g, idx) => (
                    <div key={g.id || idx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-100">{g.examTitle || g.title || 'اختبار'}</span>
                      <span className="font-mono font-black text-emerald-600">{g.score ?? g.grade} / {g.maxScore ?? 100}</span>
                    </div>
                  ))}
                  {practiceAttempts.map((pa, idx) => (
                    <div key={pa.id || idx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-100">{pa.lessonTitle || pa.lessonId}</span>
                      <span className="font-mono font-black text-indigo-600">{pa.percentage}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Homeworks & Certificates */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-500" />
                <span>الواجبات والشهادات ({homeworks.length + certificates.length})</span>
              </h3>
              {homeworks.length === 0 && certificates.length === 0 ? (
                <p className="text-xs text-slate-500">لا توجد واجبات أو شهادات مسجلة حتى الآن.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {certificates.map((c, idx) => (
                    <div key={c.id || idx} className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs">
                      <span className="font-black text-amber-900 dark:text-amber-200">{c.title || 'شهادة إتمام'}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                  ))}
                  {homeworks.map((h, idx) => (
                    <div key={h.id || idx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-100">{h.title || 'واجب عملي'}</span>
                      <span className="text-[11px] font-bold text-slate-500">{h.status || 'مكتمل'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Saved Lab Files & Submissions («حفظ وتسليم إلى النجاح») */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>أعمال ومشاريع المعمل المحفوظة ({mergedSubmissions.length})</span>
              </h3>
              <span className="text-[10px] font-bold text-slate-500">محفوظة محلياً في Nagah/ ومؤمنة بالمزامنة</span>
            </div>
            {mergedSubmissions.length === 0 ? (
              <p className="text-xs text-slate-500">استخدم زر «حفظ وتسليم إلى النجاح» من الزر العائم لحفظ أول ملف أو مشروع هنا.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                {mergedSubmissions.map((sub, idx) => (
                  <div
                    key={sub.id || sub.submissionId || idx}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 dark:text-white truncate">{sub.fileName}</div>
                      <div className="text-[10px] text-slate-500 truncate" dir="ltr">
                        {sub.localPath || sub.relativePath}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                          v{sub.version || 1}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                          sub.syncStatus === 'synced'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {sub.syncStatus === 'synced' ? 'متزامن' : 'محلي / بانتظار المزامنة'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openMaterialWithFreeLocalApp({ title: sub.fileName, localPath: sub.localPath, relativePath: sub.relativePath, fileUrl: sub.driveWebViewLink })}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                      title="فتح بالتطبيق المحلي مجاناً"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>ملف إنجاز موثق بالبيانات الفعلية المسجلة في {centerName}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
