// ============================================================================
// Nagah Domain: Safe Public Portfolio & QR Profile Resolver
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  X, 
  Sparkles, 
  ExternalLink, 
  MapPin, 
  Phone, 
  Building2, 
  Award, 
  Users, 
  BookOpen, 
  CheckCircle2, 
  ShieldCheck, 
  Trophy,
  Calendar,
  Layers,
  Printer
} from 'lucide-react';
import { PortfolioEntity, PortfolioEntityType } from '../../types/portfolio';
import { Top3Showcase } from './Top3Showcase';
import { BranchGoogleMapView } from '../../components/maps/BranchGoogleMapView';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';

interface PublicPortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: PortfolioEntityType;
  entityId: string;
  onOpenPrint?: () => void;
}

export const PublicPortfolioModal: React.FC<PublicPortfolioModalProps> = ({
  isOpen,
  onClose,
  entityType,
  entityId,
  onOpenPrint,
}) => {
  const { getPortfolio, getBranchById } = usePortfolioStore();

  if (!isOpen) return null;

  const portfolio = getPortfolio(entityType, entityId);
  const branchData = entityType === 'BRANCH' ? getBranchById(entityId) : undefined;
  const qrUrl = window.location.origin + `/#/portfolio/${entityType.toLowerCase()}/${entityId}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Top Banner / Cover */}
        <div className="relative h-44 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 p-6 flex flex-col justify-between border-b border-slate-800">
          <div className="flex items-center justify-between z-10">
            <div className="flex items-center gap-2 bg-amber-500/10 backdrop-blur-md border border-amber-500/30 px-3 py-1.5 rounded-2xl text-amber-400 text-xs font-bold shadow-xs">
              <ShieldCheck size={15} />
              <span>ملف التميز والاعتماد الرقمي الموثق — Nagah Public Portfolio</span>
            </div>

            <div className="flex items-center gap-2">
              {onOpenPrint && (
                <button
                  onClick={onOpenPrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl text-xs font-bold border border-slate-700 transition-all cursor-pointer shadow-xs"
                >
                  <Printer size={13} />
                  <span>طباعة البطاقة</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-xl transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between z-10">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-2xl border-2 border-white">
                N
              </div>
              <div>
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <span>{portfolio.title}</span>
                  <CheckCircle2 size={18} className="text-amber-400" />
                </h2>
                <p className="text-xs text-slate-300 font-medium">{portfolio.subtitle}</p>
              </div>
            </div>

            {/* QR Pill */}
            <div className="hidden sm:flex items-center gap-2.5 bg-slate-950/80 backdrop-blur-md p-2 rounded-2xl border border-slate-700">
              <QRCodeSVG value={qrUrl} size={48} level="M" />
              <div className="text-right">
                <span className="text-[9px] font-bold text-amber-400 block">QR الرسمي</span>
                <span className="text-[8px] text-slate-400 block font-mono">Public Safe Link</span>
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Description & Overview */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-xs leading-relaxed text-slate-300">
            <p>{portfolio.description}</p>
            
            {/* Meta Tags */}
            <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
              {portfolio.address && (
                <span className="flex items-center gap-1">
                  <MapPin size={12} className="text-amber-400" />
                  <span>{portfolio.address}</span>
                </span>
              )}
              {portfolio.contactPhone && (
                <span className="flex items-center gap-1 font-mono">
                  <Phone size={12} className="text-cyan-400" />
                  <span>{portfolio.contactPhone}</span>
                </span>
              )}
              <span className="flex items-center gap-1 font-mono text-slate-500">
                <Calendar size={12} />
                <span>آخر تحديث: {new Date(portfolio.updatedAt).toLocaleDateString('ar-EG')}</span>
              </span>
            </div>
          </div>

          {/* Google Maps View (if Branch or Center) */}
          {(entityType === 'BRANCH' || entityType === 'CENTER') && (
            <div>
              <h4 className="text-xs font-extrabold text-slate-200 mb-2 flex items-center gap-1.5">
                <MapPin size={14} className="text-amber-400" />
                <span>الموقع الجغرافي على Google Maps Platform</span>
              </h4>
              <BranchGoogleMapView branch={branchData} height="240px" />
            </div>
          )}

          {/* Top 3 Showcase Component */}
          {portfolio.top3Showcase.length > 0 && (
            <Top3Showcase entries={portfolio.top3Showcase} />
          )}

          {/* Approved Achievements & Projects Gallery */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Award size={16} className="text-amber-400" />
                <span>المشروعات والأنشطة المعتمدة في ملف الإنجاز ({portfolio.items.length})</span>
              </h4>
            </div>

            {portfolio.items.length === 0 ? (
              <div className="bg-slate-950/40 p-8 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                لا توجد مشروعات معتمدة منشورة حالياً في هذا الملف.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {portfolio.items.map(item => (
                  <div
                    key={item.id}
                    className="bg-slate-950 border border-slate-800 hover:border-amber-500/40 rounded-2xl overflow-hidden p-3 transition-all flex flex-col justify-between group"
                  >
                    {item.mediaUrl && (
                      <div className="relative h-32 rounded-xl overflow-hidden mb-2.5">
                        <img
                          src={item.mediaUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute top-2 right-2 bg-slate-950/80 backdrop-blur-md text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-700">
                          {item.type}
                        </span>
                      </div>
                    )}

                    <div>
                      <h5 className="text-xs font-bold text-white line-clamp-1">{item.title}</h5>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-3 pt-2 border-t border-slate-800/80">
                      <span>{item.studentName ? `${item.studentName} (${item.studentCode})` : item.branchName}</span>
                      <span className="font-mono">{item.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>النجاح للتدريب والاستشارات — بوابة التوثيق والمشروعات الرقمية</span>
          <span className="font-mono text-[11px] text-amber-400">Verified by Nagah Ecosystem</span>
        </div>
      </div>
    </div>
  );
};
