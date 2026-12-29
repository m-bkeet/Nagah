// ============================================================================
// Nagah Domain: Center Card Modal (بطاقة المركز الرسمية — Nagah Main Center Card)
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Building2, 
  Award, 
  Users, 
  BookOpen, 
  MapPin, 
  Phone, 
  Printer, 
  UploadCloud, 
  Sparkles, 
  X, 
  CheckCircle2, 
  ShieldCheck,
  Trophy,
  Layers
} from 'lucide-react';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';

interface CenterCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPortfolio: () => void;
  onOpenPrint: () => void;
  onOpenUploadAchievement: () => void;
  onOpenQRResolver: () => void;
}

export const CenterCardModal: React.FC<CenterCardModalProps> = ({
  isOpen,
  onClose,
  onOpenPortfolio,
  onOpenPrint,
  onOpenUploadAchievement,
  onOpenQRResolver,
}) => {
  const { branches, achievements, top3Entries } = usePortfolioStore();

  if (!isOpen) return null;

  const qrUrl = window.location.origin + '/#/portfolio/center/main';

  const totalStudents = branches.reduce((acc, b) => acc + b.stats.studentsCount, 0);
  const totalTrainers = branches.reduce((acc, b) => acc + b.stats.trainersCount, 0);
  const totalGroups = branches.reduce((acc, b) => acc + b.stats.groupsCount, 0);
  const totalLabs = branches.reduce((acc, b) => acc + b.stats.labsCount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Building2 size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة المركز الرسمية — Center Official Card</h3>
              <p className="text-xs text-slate-400">النجاح للتدريب والاستشارات (Nagah Training & Consulting)</p>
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
          {/* Main Center Banner */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 p-5 rounded-2xl border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-3xl shadow-2xl border-2 border-white">
                N
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-black text-white">Nagah | النجاح للتدريب والاستشارات</h2>
                  <ShieldCheck size={18} className="text-amber-400" />
                </div>
                <p className="text-xs text-slate-300 font-medium mt-1">
                  المنظومة الأكاديمية والتدريبية المتكاملة لإدارة الفروع والمعامل الذكية
                </p>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2 font-mono">
                  <span>HQ: سوهاج / مدينة بدر</span>
                  <span>•</span>
                  <span>Contact: +20 100 234 5678</span>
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
                <span className="text-[10px] font-bold text-amber-400 block group-hover:underline">QR المركز</span>
                <span className="text-[8px] text-slate-400 block font-mono">Public Safe</span>
              </div>
            </div>
          </div>

          {/* Aggregate Center Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">الفروع المعتمدة</span>
              <span className="text-xl font-black text-amber-400 mt-0.5 block">{branches.length} فروع</span>
              <span className="text-[10px] text-slate-500">{totalLabs} معامل ذكية</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">إجمالي المتدربين</span>
              <span className="text-xl font-black text-emerald-400 mt-0.5 block">{totalStudents}</span>
              <span className="text-[10px] text-slate-500">حسابات نشطة</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المجموعات والكادر</span>
              <span className="text-xl font-black text-purple-400 mt-0.5 block">{totalGroups} / {totalTrainers}</span>
              <span className="text-[10px] text-slate-500">مجموعات / مدربين</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المشروعات الموثقة</span>
              <span className="text-xl font-black text-cyan-400 mt-0.5 block">{achievements.length}</span>
              <span className="text-[10px] text-slate-500">{top3Entries.length} تتويج Top 3</span>
            </div>
          </div>

          {/* Branches Breakdown */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Building2 size={13} className="text-amber-400" />
              <span>فروع مركز النجاح المشغلة</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {branches.map(b => (
                <div key={b.branchId} className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="bg-amber-500/10 text-amber-300 font-mono font-bold text-xs px-2 py-0.5 rounded-md border border-amber-500/20">
                        {b.branchCode}
                      </span>
                      <h5 className="text-xs font-bold text-white">{b.name}</h5>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{b.address}</p>
                  </div>
                  <div className="text-left font-mono text-[11px] text-slate-300">
                    <div>{b.stats.groupsCount} مجموعات</div>
                    <div className="text-slate-500">{b.stats.studentsCount} طالب</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenPortfolio}
              className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Award size={14} />
              <span>ملف إنجاز المركز (Center Portfolio)</span>
            </button>

            <button
              onClick={onOpenUploadAchievement}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30"
            >
              <UploadCloud size={14} />
              <span>توثيق مشروع</span>
            </button>
          </div>

          <button
            onClick={onOpenPrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Printer size={14} />
            <span>طباعة بطاقة المركز المعتمدة</span>
          </button>
        </div>
      </div>
    </div>
  );
};
