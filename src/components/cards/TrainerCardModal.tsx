// ============================================================================
// Nagah Domain: Trainer & Student Card Modals
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  UserCheck, 
  GraduationCap, 
  Building2, 
  BookOpen, 
  Award, 
  Printer, 
  UploadCloud, 
  Camera, 
  X, 
  CheckCircle2, 
  Sparkles,
  Phone,
  Mail,
  ShieldCheck,
  Star,
  Copy,
  Key
} from 'lucide-react';
import { useToast } from '../../core/notifications/ToastContext';

export interface TrainerCardInfo {
  id: string;
  nameArabic: string;
  specializationArabic: string;
  branches: string[];
  courses: string[];
  groupsCount: number;
  studentsCount: number;
  phone?: string;
  email?: string;
  photoUrl?: string;
  rating?: number;
}

export interface StudentCardInfo {
  id: string;
  nameArabic: string;
  code: string; // Must strictly follow Capital Letter + 3 Digits e.g. A001
  branchName: string;
  courseName: string;
  groupName: string;
  attendanceRate: number;
  status: string;
  points: number;
  photoUrl?: string;
}

export const TrainerCardModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  trainer: TrainerCardInfo;
  onOpenPortfolio: () => void;
  onOpenPrint: () => void;
  onOpenUploadAchievement: () => void;
  onOpenQRResolver: () => void;
}> = ({
  isOpen,
  onClose,
  trainer,
  onOpenPortfolio,
  onOpenPrint,
  onOpenUploadAchievement,
  onOpenQRResolver,
}) => {
  if (!isOpen) return null;
  const qrUrl = window.location.origin + `/#/portfolio/trainer/${trainer.id}`;
  const { celebrate } = useToast();
  const assignedPassword = `Nagah@${trainer.id}`;

  const handleCopyCredentials = () => {
    navigator.clipboard.writeText(`بيانات دخول المدرب (${trainer.nameArabic}):\nاسم المستخدم: ${trainer.id}\nكلمة المرور: ${assignedPassword}`);
    celebrate('تم نسخ بيانات الدخول الخاصة بالمدرب بنجاح للإرسال والتسليم!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <UserCheck size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة المدرب المعتمد — Certified Trainer Card</h3>
              <p className="text-xs text-slate-400">{trainer.nameArabic}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 p-5 rounded-2xl border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={trainer.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={trainer.nameArabic}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500 shadow-xl"
                referrerPolicy="no-referrer"
              />
              <div>
                <h2 className="text-lg font-black text-white">{trainer.nameArabic}</h2>
                <p className="text-xs text-amber-400 font-bold mt-0.5">{trainer.specializationArabic}</p>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                  <span>الفروع: <strong className="text-slate-200">{trainer.branches.join(', ')}</strong></span>
                </div>
              </div>
            </div>

            <div onClick={onOpenQRResolver} className="bg-slate-950 p-2.5 rounded-2xl border border-slate-700 flex items-center gap-2 cursor-pointer hover:border-amber-500/50">
              <QRCodeSVG value={qrUrl} size={50} level="M" />
              <div className="text-right">
                <span className="text-[10px] font-bold text-amber-400 block">QR المدرب</span>
                <span className="text-[8px] text-slate-400 block font-mono">Profile</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">المجموعات المشرف عليها</span>
              <span className="text-lg font-black text-purple-400 mt-0.5 block">{trainer.groupsCount}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">إجمالي المتدربين</span>
              <span className="text-lg font-black text-emerald-400 mt-0.5 block">{trainer.studentsCount}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">تقييم الجودة</span>
              <span className="text-lg font-black text-amber-400 mt-0.5 flex items-center justify-center gap-1">
                <Star size={14} className="fill-amber-400" />
                <span>{trainer.rating || 4.9}</span>
              </span>
            </div>
          </div>

          {/* Admin Assigned Credentials Box */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-teal-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
                <Key size={18} />
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-teal-300 block">بيانات دخول بوابة المدرب (مخصصة من الإدارة)</span>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5 flex flex-wrap items-center gap-3">
                  <span>اسم المستخدم: <strong className="text-white">{trainer.id}</strong></span>
                  <span>كلمة المرور: <strong className="text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">{assignedPassword}</strong></span>
                </div>
              </div>
            </div>
            <button
              onClick={handleCopyCredentials}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <Copy size={13} />
              <span>نسخ بيانات الدخول</span>
            </button>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={onOpenPortfolio} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer">
              <Award size={14} className="inline ml-1" />
              <span>ملف إنجاز المدرب</span>
            </button>
            <button onClick={onOpenUploadAchievement} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30">
              <Camera size={14} className="inline ml-1" />
              <span>رفع إنجاز</span>
            </button>
          </div>
          <button onClick={onOpenPrint} className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all cursor-pointer">
            <Printer size={14} className="inline ml-1" />
            <span>طباعة بطاقة المدرب</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const StudentCardModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  student: StudentCardInfo;
  onOpenPortfolio: () => void;
  onOpenPrint: () => void;
  onOpenUploadAchievement: () => void;
  onOpenQRResolver: () => void;
}> = ({
  isOpen,
  onClose,
  student,
  onOpenPortfolio,
  onOpenPrint,
  onOpenUploadAchievement,
  onOpenQRResolver,
}) => {
  if (!isOpen) return null;
  const qrUrl = window.location.origin + `/#/portfolio/student/${student.id}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <GraduationCap size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة الطالب وسجل التميز — Student Card</h3>
              <p className="text-xs text-slate-400 font-mono">{student.code} | {student.nameArabic}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 p-5 rounded-2xl border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={student.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={student.nameArabic}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500 shadow-xl"
                referrerPolicy="no-referrer"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">{student.nameArabic}</h2>
                  <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-black text-xs">
                    {student.code}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">{student.courseName} — {student.groupName}</p>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                  <span>الفرع: <strong className="text-slate-200">{student.branchName}</strong></span>
                  <span>•</span>
                  <span className="text-emerald-400 font-mono font-bold">حضور: {student.attendanceRate}%</span>
                </div>
              </div>
            </div>

            <div onClick={onOpenQRResolver} className="bg-slate-950 p-2.5 rounded-2xl border border-slate-700 flex items-center gap-2 cursor-pointer hover:border-amber-500/50">
              <QRCodeSVG value={qrUrl} size={50} level="M" />
              <div className="text-right">
                <span className="text-[10px] font-bold text-amber-400 block">QR الطالب</span>
                <span className="text-[8px] text-slate-400 block font-mono">Portfolio</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">نقاط التميز والأوسمة</span>
              <span className="text-lg font-black text-amber-400 mt-0.5 block">{student.points} pts</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">حالة القيد والاشتراك</span>
              <span className="text-xs font-bold text-emerald-400 mt-2 block">{student.status}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">كود المتدرب الرسمي</span>
              <span className="text-sm font-mono font-black text-purple-400 mt-1.5 block">{student.code}</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={onOpenPortfolio} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer">
              <Award size={14} className="inline ml-1" />
              <span>ملف إنجاز الطالب</span>
            </button>
            <button onClick={onOpenUploadAchievement} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30">
              <Camera size={14} className="inline ml-1" />
              <span>رفع مشروع / صورة</span>
            </button>
          </div>
          <button onClick={onOpenPrint} className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all cursor-pointer">
            <Printer size={14} className="inline ml-1" />
            <span>طباعة بطاقة الطالب</span>
          </button>
        </div>
      </div>
    </div>
  );
};
