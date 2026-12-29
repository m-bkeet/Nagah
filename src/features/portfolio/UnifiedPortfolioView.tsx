// ============================================================================
// Nagah Domain: Unified Portfolio Engine View
// Phase 9 Architecture - Al-Nagah Training & Consulting
// Supports 6 Entity Types: CENTER, BRANCH, COURSE, GROUP, TRAINER, STUDENT
// ============================================================================

import React, { useState } from 'react';
import { 
  Award, 
  Building2, 
  BookOpen, 
  Users, 
  UserCheck, 
  GraduationCap, 
  UploadCloud, 
  Printer, 
  Filter, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Trophy,
  ExternalLink,
  Layers,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';
import { PortfolioEntityType, ModerationStatus, AchievementType } from '../../types/portfolio';
import { Top3Showcase } from './Top3Showcase';
import { AchievementUploadModal } from './AchievementUploadModal';
import { PublicPortfolioModal } from './PublicPortfolioModal';
import { UnifiedPrintModal, PrintCardPayload } from '../../components/print/UnifiedPrintModal';
import { PortfolioReportsModal } from './PortfolioReportsModal';

export const UnifiedPortfolioView: React.FC = () => {
  const { 
    achievements, 
    branches, 
    top3Entries, 
    updateAchievementStatus, 
    deleteAchievement,
    auditLogs 
  } = usePortfolioStore();

  const [activeEntityType, setActiveEntityType] = useState<PortfolioEntityType | 'ALL'>('ALL');
  const [activeStatusTab, setActiveStatusTab] = useState<'ALL' | 'APPROVED' | 'PENDING_APPROVAL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [activeResolver, setActiveResolver] = useState<{ entityType: PortfolioEntityType; entityId: string } | null>(null);
  const [printModalData, setPrintModalData] = useState<PrintCardPayload | null>(null);

  const pendingCount = achievements.filter(a => a.status === 'PENDING_APPROVAL').length;

  const filteredAchievements = achievements.filter(item => {
    const matchesEntity = activeEntityType === 'ALL' || item.ownerType === activeEntityType;
    const matchesStatus = activeStatusTab === 'ALL' || item.status === activeStatusTab;
    const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
    const matchesSearch = 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.studentName && item.studentName.includes(searchQuery)) ||
      (item.studentCode && item.studentCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.branchName && item.branchName.includes(searchQuery));

    return matchesEntity && matchesStatus && matchesType && matchesSearch;
  });

  const handlePrintPortfolioSummary = () => {
    setPrintModalData({
      type: 'CENTER',
      title: 'تقرير وتوثيق ملفات الإنجاز الشاملة — Nagah Portfolio Master Sheet',
      subtitle: `إجمالي المشروعات المعتمدة: ${achievements.filter(a => a.status === 'APPROVED').length} | قيد المراجعة: ${pendingCount}`,
      code: 'NAGAH-PORTFOLIO-2026',
      qrUrl: window.location.origin + '/#/portfolio/center/main',
      tableHeaders: ['عنوان الإنجاز', 'الطالب / الجهة', 'الكود الرسمي', 'الفرع / المجموعة', 'الحالة والتقييم'],
      tableData: achievements.slice(0, 15).map(a => ({
        col1: a.title,
        col2: a.studentName || a.branchName || 'المركز',
        col3: a.studentCode || 'NAGAH',
        col4: a.groupName || a.branchName || 'عام',
        col5: a.status === 'APPROVED' ? 'معتمد ومنشور' : 'قيد المراجعة',
      })),
      notes: 'تم فحص وتدقيق كافة المشروعات للتأكد من عدم وجود بيانات طبية أو سرية خاصة بالحالات الخاصة.'
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950/40 to-amber-950/30 p-6 rounded-3xl border border-slate-800 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-inner">
            <Award size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">منظومة ملفات الإنجاز الرقمية — Unified Portfolio Engine</h1>
              <span className="bg-purple-500/10 text-purple-300 border border-purple-500/30 text-xs px-2.5 py-0.5 rounded-full font-bold">
                Phase 9 Architecture
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              محرك توثيق المشروعات والشهادات المعتمدة لكافة الكيانات: المركز، الفروع، الدورات، المجموعات، المدربين، والمتدربين
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsReportsModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-cyan-500/30"
          >
            <FileSpreadsheet size={14} />
            <span>تقارير الإنجازات</span>
          </button>

          <button
            onClick={handlePrintPortfolioSummary}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-700"
          >
            <Printer size={14} />
            <span>طباعة السجل الشامل</span>
          </button>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <UploadCloud size={15} />
            <span>رفع إنجاز جديد</span>
          </button>
        </div>
      </div>

      {/* Top 3 Showcase */}
      <Top3Showcase entries={top3Entries} />

      {/* Navigation & Entity Filter Tabs */}
      <div className="bg-slate-900/70 p-3 rounded-2xl border border-slate-800 space-y-3">
        {/* 6 Entities Filter */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'ALL', label: 'الكل (All)', icon: <Layers size={14} /> },
            { id: 'CENTER', label: 'المركز (Center)', icon: <Building2 size={14} /> },
            { id: 'BRANCH', label: 'الفروع (Branches)', icon: <Building2 size={14} /> },
            { id: 'COURSE', label: 'الدورات (Courses)', icon: <BookOpen size={14} /> },
            { id: 'GROUP', label: 'المجموعات (Groups)', icon: <Users size={14} /> },
            { id: 'TRAINER', label: 'المدربون (Trainers)', icon: <UserCheck size={14} /> },
            { id: 'STUDENT', label: 'المتدربون (Students)', icon: <GraduationCap size={14} /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveEntityType(tab.id as any)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeEntityType === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Status Tabs & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full sm:w-auto">
            <button
              onClick={() => setActiveStatusTab('ALL')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeStatusTab === 'ALL' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              كافة المشروعات ({achievements.length})
            </button>

            <button
              onClick={() => setActiveStatusTab('APPROVED')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeStatusTab === 'APPROVED' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              المعتمدة للنشر ({achievements.filter(a => a.status === 'APPROVED').length})
            </button>

            <button
              onClick={() => setActiveStatusTab('PENDING_APPROVAL')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeStatusTab === 'PENDING_APPROVAL' ? 'bg-amber-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>قيد المراجعة والاعتماد</span>
              {pendingCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-amber-900 text-amber-300 text-[10px] flex items-center justify-center font-mono font-black">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>

          <div className="relative flex-1 max-w-sm w-full">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="البحث باسم الطالب (A001)، المشروع، الفرع..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Moderation Warning Bar when pending approvals exist */}
      {pendingCount > 0 && (
        <div className="bg-amber-950/40 border border-amber-500/40 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-300">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-amber-400 shrink-0" />
            <span>
              يوجد <strong className="font-bold">{pendingCount}</strong> إنجازات ومشروعات مرسلة من الطلاب بانتظار اعتماد المدرب لتظهر في البوابة العامة.
            </span>
          </div>
          <button
            onClick={() => setActiveStatusTab('PENDING_APPROVAL')}
            className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-lg text-xs transition-colors cursor-pointer"
          >
            مراجعة الآن
          </button>
        </div>
      )}

      {/* Achievements Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredAchievements.map(item => {
          const isPending = item.status === 'PENDING_APPROVAL';

          return (
            <div
              key={item.id}
              className={`bg-slate-900/90 rounded-3xl border transition-all duration-200 shadow-xl overflow-hidden flex flex-col justify-between group ${
                isPending
                  ? 'border-amber-500/50 hover:border-amber-400'
                  : 'border-slate-800 hover:border-purple-500/50'
              }`}
            >
              <div>
                {/* Media Image Thumbnail */}
                {item.mediaUrl && (
                  <div className="relative h-44 bg-slate-950 overflow-hidden">
                    <img
                      src={item.mediaUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />

                    {/* Type Badge */}
                    <span className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur-md text-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-xl border border-amber-500/30">
                      {item.type}
                    </span>

                    {/* Status Badge */}
                    <span className={`absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-xl border ${
                      item.status === 'APPROVED'
                        ? 'bg-emerald-950/90 text-emerald-300 border-emerald-700'
                        : 'bg-amber-950/90 text-amber-300 border-amber-700 animate-pulse'
                    }`}>
                      {item.status === 'APPROVED' ? 'معتمد ومنشور' : 'بانتظار الاعتماد'}
                    </span>
                  </div>
                )}

                {/* Content */}
                <div className="p-5 space-y-3">
                  <h3 className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  {/* Student / Owner Meta */}
                  <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-1.5 text-xs">
                    {item.studentName && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">الطالب:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white">{item.studentName}</span>
                          <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-1.5 py-0.2 rounded font-mono font-bold text-[10px]">
                            {item.studentCode}
                          </span>
                        </div>
                      </div>
                    )}

                    {item.groupName && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">المجموعة:</span>
                        <span className="text-purple-300 font-medium truncate max-w-[170px]">{item.groupName}</span>
                      </div>
                    )}

                    {item.branchName && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">الفرع:</span>
                        <span className="text-slate-300 font-medium">{item.branchName}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
                <div className="text-[10px] text-slate-500 font-mono">
                  {item.date}
                </div>

                <div className="flex items-center gap-1.5">
                  {isPending ? (
                    <>
                      <button
                        onClick={() => updateAchievementStatus(item.id, 'APPROVED', 'المشرف الأكاديمي')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 size={13} />
                        <span>اعتماد ونشر</span>
                      </button>

                      <button
                        onClick={() => updateAchievementStatus(item.id, 'REJECTED', 'المشرف الأكاديمي')}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-rose-950 text-rose-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        رفض
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setActiveResolver({ entityType: item.ownerType, entityId: item.ownerId })}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <ExternalLink size={12} />
                        <span>معاينة الملف</span>
                      </button>

                      <button
                        onClick={() => deleteAchievement(item.id)}
                        className="px-2.5 py-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        حذف
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      {isUploadModalOpen && (
        <AchievementUploadModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          uploaderRole="ADMIN"
          uploaderName="المشرف العام"
        />
      )}

      {isReportsModalOpen && (
        <PortfolioReportsModal
          isOpen={isReportsModalOpen}
          onClose={() => setIsReportsModalOpen(false)}
        />
      )}

      {activeResolver && (
        <PublicPortfolioModal
          isOpen={!!activeResolver}
          onClose={() => setActiveResolver(null)}
          entityType={activeResolver.entityType}
          entityId={activeResolver.entityId}
        />
      )}

      {printModalData && (
        <UnifiedPrintModal
          isOpen={!!printModalData}
          onClose={() => setPrintModalData(null)}
          data={printModalData}
        />
      )}
    </div>
  );
};
