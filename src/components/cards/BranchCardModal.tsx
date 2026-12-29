// ============================================================================
// Nagah Domain: Branch Card Modal (بطاقة الفرع المعتمدة)
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Building2, 
  MapPin, 
  Phone, 
  UserCheck, 
  Users, 
  BookOpen, 
  Printer, 
  Share2, 
  UploadCloud, 
  ExternalLink, 
  X, 
  Calendar,
  Layers,
  Award,
  Sparkles
} from 'lucide-react';
import { BranchEntity } from '../../types/branches';
import { BranchGoogleMapView } from '../maps/BranchGoogleMapView';

interface BranchCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  branch: BranchEntity;
  onOpenPortfolio: () => void;
  onOpenPrint: () => void;
  onOpenUploadAchievement: () => void;
  onOpenQRResolver: () => void;
}

export const BranchCardModal: React.FC<BranchCardModalProps> = ({
  isOpen,
  onClose,
  branch,
  onOpenPortfolio,
  onOpenPrint,
  onOpenUploadAchievement,
  onOpenQRResolver,
}) => {
  if (!isOpen) return null;

  const qrUrl = window.location.origin + `/#/portfolio/branch/${branch.branchId}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Building2 size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة الفرع الرسمية — Branch Card</h3>
              <p className="text-xs text-slate-400 font-mono">{branch.branchCode} | {branch.name}</p>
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
          {/* Main Branch Identity Banner */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 p-5 rounded-2xl border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-xl border-2 border-white">
                {branch.branchCode}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">{branch.name}</h2>
                  <span className="bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {branch.status === 'ACTIVE' ? 'نشط ومعتمد' : 'تحت الصيانة'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                  <MapPin size={13} className="text-amber-400 shrink-0" />
                  <span>{branch.address}</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono">
                  <Phone size={13} className="text-cyan-400 shrink-0" />
                  <span>{branch.phone}</span>
                  <span className="text-slate-600">|</span>
                  <UserCheck size={13} className="text-purple-400 shrink-0" />
                  <span>المدير: {branch.manager}</span>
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
                <span className="text-[10px] font-bold text-amber-400 block group-hover:underline">QR الفرع</span>
                <span className="text-[8px] text-slate-400 block font-mono">Scan Profile</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المعامل الذكية</span>
              <span className="text-xl font-black text-amber-400 mt-0.5 block">{branch.stats.labsCount}</span>
              <span className="text-[10px] text-slate-500">{branch.stats.computersCount} حاسوب مجهز</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المجموعات الصفية</span>
              <span className="text-xl font-black text-purple-400 mt-0.5 block">{branch.stats.groupsCount}</span>
              <span className="text-[10px] text-slate-500">مجموعات نشطة</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">المدربون المعتمدون</span>
              <span className="text-xl font-black text-cyan-400 mt-0.5 block">{branch.stats.trainersCount}</span>
              <span className="text-[10px] text-slate-500">كادر متخصص</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">إجمالي المتدربين</span>
              <span className="text-xl font-black text-emerald-400 mt-0.5 block">{branch.stats.studentsCount}</span>
              <span className="text-[10px] text-slate-500">طالب وطالبة</span>
            </div>
          </div>

          {/* Google Maps View */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
              <MapPin size={13} className="text-amber-400" />
              <span>موقع الفرع عبر Google Maps Platform</span>
            </h4>
            <BranchGoogleMapView branch={branch} height="200px" />
          </div>

          {/* Description */}
          <div className="bg-slate-950/50 p-4 rounded-2xl border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
            <p>{branch.description}</p>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenPortfolio}
              className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Award size={14} />
              <span>ملف الإنجاز (Portfolio)</span>
            </button>

            <button
              onClick={onOpenUploadAchievement}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30"
            >
              <UploadCloud size={14} />
              <span>رفع إنجاز</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenPrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Printer size={14} />
              <span>طباعة بطاقة الفرع وجدول الحصص</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
