// ============================================================================
// Nagah Domain: Branches Management View (إدارة الفروع — Phase 9)
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

import React, { useState } from 'react';
import { 
  Building2, 
  Plus, 
  Search, 
  Filter, 
  MapPin, 
  Phone, 
  UserCheck, 
  Users, 
  BookOpen, 
  Monitor, 
  Printer, 
  Award, 
  UploadCloud, 
  ExternalLink, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Calendar,
  Share2,
  FolderOpen,
  Edit3,
  Compass
} from 'lucide-react';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';
import { BranchEntity } from '../../types/branches';
import { BranchId } from '../../types/identity';
import { BranchGoogleMapView } from '../../components/maps/BranchGoogleMapView';
import { BranchCardModal } from '../../components/cards/BranchCardModal';
import { CenterCardModal } from '../../components/cards/CenterCardModal';
import { PublicPortfolioModal } from '../portfolio/PublicPortfolioModal';
import { AchievementUploadModal } from '../portfolio/AchievementUploadModal';
import { UnifiedPrintModal, PrintCardPayload } from '../../components/print/UnifiedPrintModal';
import { Top3Showcase } from '../portfolio/Top3Showcase';

export const BranchesManagementView: React.FC = () => {
  const { branches, addBranch, updateBranch, top3Entries } = usePortfolioStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals state
  const [isAddBranchModalOpen, setIsAddBranchModalOpen] = useState(false);
  const [selectedBranchForCard, setSelectedBranchForCard] = useState<BranchEntity | null>(null);
  const [selectedBranchForEdit, setSelectedBranchForEdit] = useState<BranchEntity | null>(null);
  const [isCenterCardOpen, setIsCenterCardOpen] = useState(false);
  
  const [portfolioModalData, setPortfolioModalData] = useState<{ entityType: 'BRANCH' | 'CENTER'; entityId: string } | null>(null);
  const [uploadModalData, setUploadModalData] = useState<{ branchId: BranchId } | null>(null);
  const [printModalData, setPrintModalData] = useState<PrintCardPayload | null>(null);

  // New Branch Form
  const [newBranchCode, setNewBranchCode] = useState('BR03');
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState('+20 ');
  const [newManager, setNewManager] = useState('');
  const [newLat, setNewLat] = useState('26.5569');
  const [newLng, setNewLng] = useState('31.6948');
  const [newDescription, setNewDescription] = useState('');
  const [newLabsCount, setNewLabsCount] = useState(2);
  const [newComputersCount, setNewComputersCount] = useState(30);

  const filteredBranches = branches.filter(b => {
    const matchesSearch = b.name.includes(searchQuery) || b.branchCode.toLowerCase().includes(searchQuery.toLowerCase()) || b.address.includes(searchQuery);
    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const lat = parseFloat(newLat) || 26.5569;
    const lng = parseFloat(newLng) || 31.6948;
    const branchId = `BRANCH_${newBranchCode.toUpperCase()}`;

    addBranch({
      branchId,
      branchCode: newBranchCode,
      name: newName,
      address: newAddress,
      phone: newPhone,
      manager: newManager || 'المشرف المسؤول',
      status: 'ACTIVE',
      googleMapsUrl: `https://maps.google.com/?q=${lat},${lng}`,
      coordinates: { lat, lng },
      description: newDescription || `فرع جديد معتمد لأكاديمية النجاح للتدريب والاستشارات (${newName}).`,
      logo: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=150&auto=format&fit=crop&q=60',
      stats: {
        labsCount: Number(newLabsCount) || 2,
        groupsCount: 0,
        trainersCount: 0,
        studentsCount: 0,
        computersCount: Number(newComputersCount) || 30,
      }
    });

    setIsAddBranchModalOpen(false);
    setNewName('');
    setNewAddress('');
    setNewDescription('');
  };

  const handleOpenPrintForBranch = (b: BranchEntity) => {
    setPrintModalData({
      type: 'BRANCH',
      title: b.name,
      subtitle: b.description,
      code: b.branchCode,
      branchName: b.name,
      qrUrl: window.location.origin + `/#/portfolio/branch/${b.branchId}`,
      metadata: {
        'المدير المسؤول': b.manager,
        'هاتف التواصل': b.phone,
        'المعامل الذكية': `${b.stats.labsCount} معامل`,
        'أجهزة الحاسوب': `${b.stats.computersCount} جهاز`,
        'المجموعات الصفية': `${b.stats.groupsCount} مجموعات`,
        'إجمالي المتدربين': `${b.stats.studentsCount} طالب`,
      },
      tableHeaders: ['المعمل / القاعة', 'السعة والتجهيزات', 'المدرب المشرف', 'الحالة التشغيلية'],
      tableData: [
        { col1: 'معمل الحاسب الرئيسي (Lab 1)', col2: '16 حاسوب + شاشة ذكية', col3: 'م. طارق الصاوي', col4: 'جاهز ونشط' },
        { col1: 'معمل الروبوتات والذكاء الاصطناعي (Lab 2)', col2: '16 حاسوب + Kits', col3: 'أ. هبة النجار', col4: 'جاهز ونشط' },
        { col1: 'قاعة المحاضرات واللغات (Lab 3)', col2: '16 حاسوب + Audio', col3: 'م. زياد الشامي', col4: 'جاهز ونشط' },
      ],
      notes: 'تم التحقق من جاهزية المعامل وأجهزة الحواسيب وشبكات الاتصال السحابي.'
    });
  };

  const handleOpenPrintScheduleForBranch = (b: BranchEntity) => {
    setPrintModalData({
      type: 'SCHEDULE',
      title: `الجدول الزمني لحصص ومعامل ${b.name}`,
      subtitle: `خطة التشغيل الأسبوعية — كود الفرع: ${b.branchCode}`,
      code: `${b.branchCode}-SCH-2026`,
      branchName: b.name,
      qrUrl: window.location.origin + `/#/portfolio/branch/${b.branchId}`,
      tableHeaders: ['اليوم والتوقيت', 'المجموعة الصفية', 'المقرر التدريبي', 'المدرب المسؤول', 'القاعة المحددة'],
      tableData: [
        { col1: 'السبت (16:00 - 18:00)', col2: 'GRP-NGH-101', col3: 'أساسيات بايثون والبرمجة', col4: 'م. طارق الصاوي', col5: 'معمل 1' },
        { col1: 'الأحد (14:00 - 16:00)', col2: 'GRP-BDR-201', col3: 'حاسب الصف الأول الإعدادي', col4: 'أ. هبة النجار', col5: 'معمل A' },
        { col1: 'الثلاثاء (16:00 - 18:00)', col2: 'GRP-NGH-102', col3: 'معمل الذكاء الاصطناعي', col4: 'م. طارق الصاوي', col5: 'معمل 1' },
        { col1: 'الأربعاء (14:00 - 16:00)', col2: 'GRP-BDR-202', col3: 'برمجة وتصميم الويب', col4: 'أ. هبة النجار', col5: 'معمل A' },
      ],
      notes: 'يرجى الالتزام التام بالتوقيتات ومراجعة كشوفات الحضور الإلكترونية عبر الكشك الذكي.'
    });
  };

  const handleOpenPrintCenter = () => {
    setPrintModalData({
      type: 'CENTER',
      title: 'Nagah | النجاح للتدريب والاستشارات',
      subtitle: 'البطاقة الرسمية للمركز والمنظومة الأكاديمية للفروع والمعامل الذكية',
      code: 'NAGAH-CENTER-HQ',
      qrUrl: window.location.origin + '/#/portfolio/center/main',
      metadata: {
        'المقر الرئيسي': 'سوهاج — شارع الجمهورية / مدينة بدر',
        'هاتف الإدارة': '+20 100 234 5678',
        'الفروع المعتمدة': `${branches.length} فروع`,
        'إجمالي المعامل': `${branches.reduce((a, b) => a + b.stats.labsCount, 0)} معمل ذكي`,
        'إجمالي المتدربين': `${branches.reduce((a, b) => a + b.stats.studentsCount, 0)} متدرب`,
      },
      tableHeaders: ['اسم الفرع', 'كود الفرع', 'المدير المسؤول', 'المعامل', 'المتدربون'],
      tableData: branches.map(b => ({
        col1: b.name,
        col2: b.branchCode,
        col3: b.manager,
        col4: `${b.stats.labsCount} معامل`,
        col5: `${b.stats.studentsCount} طالب`,
      })),
      notes: 'الوثيقة معتمدة وموثقة إلكترونياً من الإدارة العليا لمركز النجاح.'
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Center Overview Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 p-6 rounded-3xl border border-slate-800 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
            <Building2 size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">إدارة الفروع والمراكز — Branches Management</h1>
              <span className="bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs px-2.5 py-0.5 rounded-full font-bold">
                {branches.length} فروع معتمدة
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              النجاح للتدريب والاستشارات — متابعة الفروع، المعامل الذكية، بطاقات الاعتماد، وملفات الإنجاز العامة
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsCenterCardOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30 shadow-xs"
          >
            <Sparkles size={14} />
            <span>بطاقة المركز (Center Card)</span>
          </button>

          <button
            onClick={handleOpenPrintCenter}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-700 shadow-xs"
          >
            <Printer size={14} />
            <span>طباعة تقرير المركز</span>
          </button>

          <button
            onClick={() => setIsAddBranchModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Plus size={15} />
            <span>إضافة فرع جديد</span>
          </button>
        </div>
      </div>

      {/* Top 3 Showcase Banner Across All Branches */}
      <Top3Showcase
        entries={top3Entries}
        title="منصة المتميزين على مستوى الفروع (Nagah Top 3 Showcase)"
        subtitle="أفضل المشروعات والطلاب الحاصلين على أعلى درجات التقييم في معامل الفروع"
      />

      {/* Interactive Google Map of All Branches */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
            <Compass size={14} className="text-amber-400" />
            <span>الخارطة الجغرافية لفروع المركز — Google Maps Platform</span>
          </h3>
          <span className="text-[11px] text-slate-500 font-mono">Live Coordinates & Routing Ready</span>
        </div>
        <BranchGoogleMapView branches={branches} height="260px" />
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <div className="relative flex-1 w-full">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="البحث باسم الفرع، كود الفرع، أو العنوان..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'كل الفروع' },
            { id: 'ACTIVE', label: 'النشطة' },
            { id: 'MAINTENANCE', label: 'صيانة' },
          ].map(s => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                statusFilter === s.id
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Branch Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredBranches.map(branch => {
          return (
            <div
              key={branch.branchId}
              className="bg-slate-900/90 rounded-3xl border border-slate-800 hover:border-amber-500/50 transition-all duration-200 shadow-xl overflow-hidden flex flex-col justify-between group"
            >
              <div>
                {/* Card Top Header */}
                <div className="p-5 border-b border-slate-800/80 bg-slate-950/40 flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-lg border-2 border-white/90 shrink-0">
                      {branch.branchCode}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base text-white group-hover:text-amber-300 transition-colors">
                          {branch.name}
                        </h3>
                        <span className="bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                          {branch.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 line-clamp-1">
                        <MapPin size={13} className="text-amber-400 shrink-0" />
                        <span>{branch.address}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono">
                        <Phone size={12} className="text-cyan-400 shrink-0" />
                        <span>{branch.phone}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-300">المدير: {branch.manager}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedBranchForCard(branch)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
                    title="معاينة بطاقة الفرع"
                  >
                    <Share2 size={15} />
                  </button>
                </div>

                {/* Key Branch Metrics */}
                <div className="grid grid-cols-4 gap-2 p-4 bg-slate-950/70 border-b border-slate-800/60 text-center">
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block">المعامل</span>
                    <span className="text-sm font-black text-amber-400 mt-0.5 block">{branch.stats.labsCount}</span>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block">المجموعات</span>
                    <span className="text-sm font-black text-purple-400 mt-0.5 block">{branch.stats.groupsCount}</span>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block">المدربون</span>
                    <span className="text-sm font-black text-cyan-400 mt-0.5 block">{branch.stats.trainersCount}</span>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block">المتدربون</span>
                    <span className="text-sm font-black text-emerald-400 mt-0.5 block">{branch.stats.studentsCount}</span>
                  </div>
                </div>

                {/* Description */}
                <div className="p-4 text-xs text-slate-300 leading-relaxed">
                  <p className="line-clamp-2">{branch.description}</p>
                </div>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="p-4 bg-slate-950 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setSelectedBranchForCard(branch)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    عرض البطاقة
                  </button>

                  <button
                    onClick={() => setPortfolioModalData({ entityType: 'BRANCH', entityId: branch.branchId })}
                    className="px-3 py-1.5 bg-purple-950/60 hover:bg-purple-900 text-purple-300 border border-purple-800/60 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Award size={13} />
                    <span>ملف الإنجاز</span>
                  </button>

                  <button
                    onClick={() => setUploadModalData({ branchId: branch.branchId })}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <UploadCloud size={13} />
                    <span>رفع إنجاز</span>
                  </button>

                  <button
                    onClick={() => window.open(branch.googleMapsUrl, '_blank', 'noopener,noreferrer')}
                    className="px-2.5 py-1.5 bg-cyan-950/60 hover:bg-cyan-900 text-cyan-300 border border-cyan-800/60 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                    title="فتح في خرائط جوجل"
                  >
                    <ExternalLink size={12} />
                    <span>الخرائط</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenPrintScheduleForBranch(branch)}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    title="طباعة الجدول الزمني"
                  >
                    <Calendar size={13} />
                  </button>

                  <button
                    onClick={() => handleOpenPrintForBranch(branch)}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-md shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Printer size={13} />
                    <span>طباعة</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Branch Modal */}
      {isAddBranchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Plus size={18} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">إضافة فرع جديد للمركز</h3>
                  <p className="text-xs text-slate-400">تهيئة المعامل والموقع الجغرافي وبطاقة الاعتماد</p>
                </div>
              </div>

              <button
                onClick={() => setIsAddBranchModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBranch} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">كود الفرع *</label>
                  <input
                    type="text"
                    required
                    value={newBranchCode}
                    onChange={e => setNewBranchCode(e.target.value.toUpperCase())}
                    placeholder="مثال: BR03"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-amber-400 font-mono font-bold uppercase focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">اسم الفرع *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="مثال: فرع طهطا / فرع أخميم"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">العنوان بالتفصيل *</label>
                <input
                  type="text"
                  required
                  value={newAddress}
                  onChange={e => setNewAddress(e.target.value)}
                  placeholder="مثال: شارع المحطة — بجوار البنك الأهلي، الدور الثالث"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">هاتف التواصل</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    placeholder="+20 10..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">المدير المسؤول</label>
                  <input
                    type="text"
                    value={newManager}
                    onChange={e => setNewManager(e.target.value)}
                    placeholder="اسم مدير الفرع"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Coordinates */}
              <div className="grid grid-cols-2 gap-3 bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">إحداثيات Latitude (Google Maps)</label>
                  <input
                    type="text"
                    value={newLat}
                    onChange={e => setNewLat(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">إحداثيات Longitude (Google Maps)</label>
                  <input
                    type="text"
                    value={newLng}
                    onChange={e => setNewLng(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Labs & Equipment */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">عدد المعامل الذكية</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newLabsCount}
                    onChange={e => setNewLabsCount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">إجمالي أجهزة الحواسيب</label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={newComputersCount}
                    onChange={e => setNewComputersCount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">الوصف والتفاصيل</label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  placeholder="وصف مختصر للفرع وإمكانياته وتخصصاته التدريبية..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddBranchModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <CheckCircle2 size={14} />
                  <span>تأكيد إنشاء الفرع</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branch Card Modal */}
      {selectedBranchForCard && (
        <BranchCardModal
          isOpen={!!selectedBranchForCard}
          onClose={() => setSelectedBranchForCard(null)}
          branch={selectedBranchForCard}
          onOpenPortfolio={() => {
            setPortfolioModalData({ entityType: 'BRANCH', entityId: selectedBranchForCard.branchId });
          }}
          onOpenPrint={() => handleOpenPrintForBranch(selectedBranchForCard)}
          onOpenUploadAchievement={() => setUploadModalData({ branchId: selectedBranchForCard.branchId })}
          onOpenQRResolver={() => setPortfolioModalData({ entityType: 'BRANCH', entityId: selectedBranchForCard.branchId })}
        />
      )}

      {/* Center Card Modal */}
      {isCenterCardOpen && (
        <CenterCardModal
          isOpen={isCenterCardOpen}
          onClose={() => setIsCenterCardOpen(false)}
          onOpenPortfolio={() => setPortfolioModalData({ entityType: 'CENTER', entityId: 'main' })}
          onOpenPrint={handleOpenPrintCenter}
          onOpenUploadAchievement={() => setUploadModalData({ branchId: 'BRANCH_NAGAH' })}
          onOpenQRResolver={() => setPortfolioModalData({ entityType: 'CENTER', entityId: 'main' })}
        />
      )}

      {/* Public Portfolio Modal */}
      {portfolioModalData && (
        <PublicPortfolioModal
          isOpen={!!portfolioModalData}
          onClose={() => setPortfolioModalData(null)}
          entityType={portfolioModalData.entityType}
          entityId={portfolioModalData.entityId}
          onOpenPrint={() => {
            if (portfolioModalData.entityType === 'CENTER') handleOpenPrintCenter();
            else {
              const b = branches.find(br => br.branchId === portfolioModalData.entityId) || branches[0];
              handleOpenPrintForBranch(b);
            }
          }}
        />
      )}

      {/* Achievement Upload Modal */}
      {uploadModalData && (
        <AchievementUploadModal
          isOpen={!!uploadModalData}
          onClose={() => setUploadModalData(null)}
          defaultBranchId={uploadModalData.branchId}
          defaultOwnerType="BRANCH"
          defaultOwnerId={uploadModalData.branchId}
          uploaderRole="ADMIN"
          uploaderName="المشرف العام"
        />
      )}

      {/* Unified Print Modal */}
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
