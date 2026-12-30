// ============================================================================
// Nagah Domain: Course Card Modal (بطاقة المقرر التدريبي)
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  BookOpen, 
  Building2, 
  UserCheck, 
  Users, 
  Calendar, 
  Printer, 
  UploadCloud, 
  Award, 
  X, 
  CheckCircle2, 
  Sparkles, 
  Clock,
  Layers
} from 'lucide-react';

export interface CourseCardInfo {
  id: string;
  courseCode: string;
  titleArabic: string;
  descriptionArabic: string;
  branchName: string;
  trainers: string[];
  groupsCount: number;
  studentsCount: number;
  durationWeeks: number;
  totalHours: number;
  level: string;
  category: string;
}

interface CourseCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: CourseCardInfo;
  onOpenPortfolio: () => void;
  onOpenPrint: () => void;
  onOpenUploadAchievement: () => void;
  onOpenQRResolver: () => void;
}

export const CourseCardModal: React.FC<CourseCardModalProps> = ({
  isOpen,
  onClose,
  course,
  onOpenPortfolio,
  onOpenPrint,
  onOpenUploadAchievement,
  onOpenQRResolver,
}) => {
  if (!isOpen) return null;

  const qrUrl = window.location.origin + `/#/portfolio/course/${course.id}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <BookOpen size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة الدورة التدريبية — Course Card</h3>
              <p className="text-xs text-slate-400 font-mono">{course.courseCode} | {course.titleArabic}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Banner */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 p-5 rounded-2xl border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-xl border-2 border-white">
                {course.courseCode.substring(0, 3)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">{course.titleArabic}</h2>
                  <span className="bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                    {course.courseCode}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">{course.category} — المستوى: {course.level}</p>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                  <span>الفرع: <strong className="text-slate-200">{course.branchName}</strong></span>
                  <span>•</span>
                  <span>المدة: <strong className="text-slate-200">{course.totalHours} ساعة ({course.durationWeeks} أسابيع)</strong></span>
                </p>
              </div>
            </div>

            {/* QR Card */}
            <div
              onClick={onOpenQRResolver}
              className="bg-slate-950 p-2.5 rounded-2xl border border-slate-700 flex items-center gap-2.5 cursor-pointer hover:border-amber-500/50 transition-all group"
            >
              <QRCodeSVG value={qrUrl} size={54} level="M" />
              <div className="text-right">
                <span className="text-[10px] font-bold text-amber-400 block group-hover:underline">QR الدورة</span>
                <span className="text-[8px] text-slate-400 block font-mono">Course Public</span>
              </div>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المجموعات المفعلة</span>
              <span className="text-xl font-black text-purple-400 mt-0.5 block">{course.groupsCount}</span>
            </div>
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المتدربون المسجلون</span>
              <span className="text-xl font-black text-emerald-400 mt-0.5 block">{course.studentsCount}</span>
            </div>
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">الساعات المعتمدة</span>
              <span className="text-xl font-black text-cyan-400 mt-0.5 block">{course.totalHours}h</span>
            </div>
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المدربون المعتمدون</span>
              <span className="text-xl font-black text-amber-400 mt-0.5 block">{course.trainers.length}</span>
            </div>
          </div>

          {/* Description */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-xs text-slate-300 leading-relaxed">
            <h4 className="font-bold text-white mb-1">وصف المقرر ومخرجات التعلم</h4>
            <p>{course.descriptionArabic}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenPortfolio}
              className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Award size={14} />
              <span>ملف إنجاز الدورة</span>
            </button>

            <button
              onClick={onOpenUploadAchievement}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30"
            >
              <UploadCloud size={14} />
              <span>رفع مشروع</span>
            </button>
          </div>

          <button
            onClick={onOpenPrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Printer size={14} />
            <span>طباعة بطاقة الدورة وجدول المحاضرات</span>
          </button>
        </div>
      </div>
    </div>
  );
};
