// ============================================================================
// Nagah Domain: Group Card Modal (بطاقة المجموعة والتقييم الأكاديمي)
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Users, 
  Building2, 
  UserCheck, 
  Calendar, 
  Clock, 
  Printer, 
  Award, 
  X, 
  CheckCircle2, 
  ShieldCheck, 
  GraduationCap, 
  Languages,
  Layers,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';
import { AssessmentFrequency } from '../../types/portfolio';
import { DEMO_STUDENTS } from '../../core/constants/demoData';

export interface GroupCardInfo {
  id: string;
  groupCode: string;
  nameArabic: string;
  courseNameArabic: string;
  branchId: string;
  branchLabel: string;
  roomNameArabic: string;
  trainerNameArabic: string;
  daysOfWeek: string[];
  startTime: string;
  endTime: string;
  capacity: number;
  enrolledCount: number;
  curriculumType?: 'عربي' | 'لغات (Languages)';
  gradeLevel?: string;
  sessionDurationMinutes?: number;
}

interface GroupCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: GroupCardInfo;
  onOpenPortfolio: () => void;
  onOpenPrint: () => void;
  onOpenPrintSchedule: () => void;
  onOpenQRResolver: () => void;
}

export const GroupCardModal: React.FC<GroupCardModalProps> = ({
  isOpen,
  onClose,
  group,
  onOpenPortfolio,
  onOpenPrint,
  onOpenPrintSchedule,
  onOpenQRResolver,
}) => {
  const { groupAssessmentSettings, setGroupAssessmentFrequency } = usePortfolioStore();

  if (!isOpen) return null;

  const currentFrequency: AssessmentFrequency = groupAssessmentSettings[group.id] || 'WEEKLY';
  const qrUrl = window.location.origin + `/#/portfolio/group/${group.id}`;

  const groupStudents = DEMO_STUDENTS.slice(0, Math.min(group.enrolledCount, 12)).map((s, idx) => ({
    ...s,
    code: (s as any).studentCode || (s as any).code || `A00${idx + 1}`,
    attendanceRate: 90 + (idx % 10),
    assessmentScore: 88 + (idx * 3) % 12,
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Users size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة المجموعة الصفية — Group Card</h3>
              <p className="text-xs text-slate-400 font-mono">{group.groupCode} | {group.nameArabic}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Main Group Banner */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-purple-950/30 p-5 rounded-2xl border border-purple-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-xl border-2 border-white">
                N
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">{group.nameArabic}</h2>
                  <span className="bg-purple-950 text-purple-300 border border-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                    {group.groupCode}
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-medium mt-1">{group.courseNameArabic}</p>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Building2 size={13} className="text-amber-400" />
                    <span>{group.branchLabel}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <UserCheck size={13} className="text-cyan-400" />
                    <span>المدرب: <strong className="text-slate-200">{group.trainerNameArabic}</strong></span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Languages size={13} className="text-emerald-400" />
                    <span>{group.curriculumType || 'عربي / لغات (Bilingual)'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* QR Card */}
            <div
              onClick={onOpenQRResolver}
              className="bg-slate-950 p-2.5 rounded-2xl border border-slate-700 flex items-center gap-2.5 cursor-pointer hover:border-purple-500/50 transition-all group"
            >
              <QRCodeSVG value={qrUrl} size={54} level="M" />
              <div className="text-right">
                <span className="text-[10px] font-bold text-purple-400 block group-hover:underline">QR المجموعة</span>
                <span className="text-[8px] text-slate-400 block font-mono">Scan Roster</span>
              </div>
            </div>
          </div>

          {/* Schedule & Assessment Frequency Config Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Timing & Lab */}
            <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-amber-400" /> أيام المحاضرات:
                </span>
                <span className="font-bold text-white">{group.daysOfWeek.join(' — ')}</span>
              </div>

              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} className="text-cyan-400" /> توقيت الحصة والمدة:
                </span>
                <span className="font-bold font-mono text-white">
                  {group.startTime} إلى {group.endTime} (120 دقيقة)
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Building2 size={14} className="text-purple-400" /> القاعة المخصصة:
                </span>
                <span className="font-bold text-slate-200">{group.roomNameArabic}</span>
              </div>
            </div>

            {/* Assessment Frequency Config */}
            <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Award size={14} className="text-amber-400" /> دورية التقييم المعتمدة (Assessment Frequency)
                  </span>
                  <span className="text-[10px] text-purple-400 font-mono font-bold">Auto-Sync</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-3">
                  تحديد جدول تسجيل درجات التقييم للحصة والأنشطة العملية لهذه المجموعة:
                </p>
              </div>

              <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setGroupAssessmentFrequency(group.id, 'DAILY')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                    currentFrequency === 'DAILY'
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  تقييم يومي (Daily)
                </button>

                <button
                  type="button"
                  onClick={() => setGroupAssessmentFrequency(group.id, 'WEEKLY')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                    currentFrequency === 'WEEKLY'
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  تقييم أسبوعي (Weekly)
                </button>
              </div>
            </div>
          </div>

          {/* Students Roster with Mandatory Student Codes (A001, A002, etc.) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <GraduationCap size={15} className="text-amber-400" />
                <span>قائمة المتدربين المسجلين في المجموعة ({groupStudents.length} / {group.capacity})</span>
              </h4>
              <span className="text-[11px] font-mono text-slate-400">Student Code: Capital + 3 Digits</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-900/90 border-b border-slate-800 text-slate-400 font-bold">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">اسم الطالب</th>
                    <th className="p-3">كود الطالب الرسمي</th>
                    <th className="p-3">نسبة الحضور</th>
                    <th className="p-3">مستوى التقييم ({currentFrequency === 'DAILY' ? 'يومي' : 'أسبوعي'})</th>
                    <th className="p-3 text-center">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  {groupStudents.map((st, idx) => (
                    <tr key={st.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="p-3 font-mono text-slate-500">{idx + 1}</td>
                      <td className="p-3 font-bold text-white flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-amber-400">
                          {st.nameArabic.charAt(0)}
                        </div>
                        <span>{st.nameArabic}</span>
                      </td>
                      <td className="p-3">
                        <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-black text-xs">
                          {st.code}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-emerald-400">{st.attendanceRate}%</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-16 bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-purple-500 h-full rounded-full"
                              style={{ width: `${st.assessmentScore}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-300">{st.assessmentScore}%</span>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                          منتظم
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenPortfolio}
              className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Award size={14} />
              <span>ملف إنجاز المجموعة</span>
            </button>

            <button
              onClick={onOpenPrintSchedule}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-cyan-500/30"
            >
              <Calendar size={14} />
              <span>طباعة الجدول الزمني</span>
            </button>
          </div>

          <button
            onClick={onOpenPrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Printer size={14} />
            <span>طباعة بطاقة المجموعة وكشف المتدربين</span>
          </button>
        </div>
      </div>
    </div>
  );
};
