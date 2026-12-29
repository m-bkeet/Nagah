import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { SessionCeremonyModal } from '../components/SessionCeremonyModal';
import { SocialPublishingStudioModal } from '../components/SocialPublishingStudioModal';
import { LectureExcellenceCertificateModal, LectureCertificateInitialData } from '../components/LectureExcellenceCertificateModal';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import { getSavedActiveGroupId, resolveConcreteGroupId, saveActiveGroupId } from '../utils/activeGroupSync';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';
import {
  Trophy,
  Award,
  Star,
  Plus,
  Minus,
  Search,
  Sparkles,
  TrendingUp,
  X,
  Flame,
  CheckCircle2,
  Calendar,
  Filter,
  Users2,
  PartyPopper,
  Crown,
  Shield,
  Medal,
  Zap,
  Target,
  RefreshCw,
  Printer,
  ChevronDown,
  Share2,
  Send
} from 'lucide-react';
import { Trainee, PointTransaction, Group } from '../types';

export const PointsView: React.FC = () => {
  const { 
    activeBranchId, 
    showToast, 
    refreshKey,
    trainees: ctxTrainees,
    groups: ctxGroups,
    courses: ctxCourses = [],
    trainers: ctxTrainers = [],
    addPointsOptimistic
  } = useCenter();
  const [trainees, setTrainees] = useState<Trainee[]>(() => {
    const list = ctxTrainees || [];
    const filtered = activeBranchId !== 'all' ? list.filter(t => t.branchId === activeBranchId) : list;
    return filtered.slice().sort((a, b) => (b.points || 0) - (a.points || 0));
  });
  const [groups, setGroups] = useState<Group[]>(() => {
    const list = ctxGroups || [];
    return activeBranchId !== 'all' ? list.filter(g => g.branchId === activeBranchId) : list;
  });
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(() => !ctxTrainees || ctxTrainees.length === 0);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filters for leaderboard per group, timeframe (daily, weekly, monthly, all)
  const [selectedGroupFilter, setSelectedGroupFilter] = useState(() => resolveConcreteGroupId(getSavedActiveGroupId()) || 'all');

  useEffect(() => {
    if (selectedGroupFilter !== 'all' && groups.length > 0 && !groups.some(g => g.id === selectedGroupFilter)) {
      setSelectedGroupFilter('all');
    }
  }, [groups, selectedGroupFilter]);
  const [timeframeFilter, setTimeframeFilter] = useState<'all' | 'today' | 'weekly' | 'monthly'>('all');
  const [badgeCategoryFilter, setBadgeCategoryFilter] = useState<'all' | 'star' | 'hero' | 'project' | 'speed'>('all');

  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isCeremonyOpen, setIsCeremonyOpen] = useState(false);
  const [isSocialStudioOpen, setIsSocialStudioOpen] = useState(false);
  const [activeTrainee, setActiveTrainee] = useState<Trainee | null>(null);
  const [certInitialData, setCertInitialData] = useState<LectureCertificateInitialData | undefined>(undefined);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  const openPodiumCertificate = (t: Trainee, rankIndex: number) => {
    const grp = groups.find(g => g.id === t.groupId);
    const crs = ctxCourses.find(c => c.id === (t.courseId || grp?.courseId));
    const trn = ctxTrainers.find((tr: any) => tr.id === (crs?.trainerId || grp?.trainerId));
    const rankLabels = ['المركز الأول 🥇🏆', 'المركز الثاني 🥈✨', 'المركز الثالث 🥉⭐'];
    setCertInitialData({
      traineeId: t.id,
      traineeName: t.fullName,
      traineeCode: t.code,
      traineePhoto: getResolvedTraineePhoto(t),
      traineePhone: t.phone,
      courseId: crs?.id || t.courseId,
      courseName: crs?.name || (t as any).courseName || 'الدورة التدريبية',
      groupId: grp?.id,
      groupName: grp?.name || t.groupName || 'المجموعة التدريبية',
      whatsappGroupLink: grp?.whatsappGroupLink || (grp as any)?.whatsappLink,
      lectureTitle: `لوحة الشرف وتصدر النقاط — ${rankLabels[rankIndex] || 'التميز'}`,
      awardTitle: rankIndex === 0 ? 'نجم المركز الأول وبطل التميز 🥇🏆' : rankLabels[rankIndex] || 'شهادة تقدير وتميز 📜',
      trainerName: trn?.name || (crs as any)?.trainerName,
      points: t.points || (rankIndex === 0 ? 30 : 20),
      stars: 5
    });
    setIsCertModalOpen(true);
  };

  const [adjustAmount, setAdjustAmount] = useState<number>(10);
  const [adjustType, setAdjustType] = useState<'add' | 'deduct'>('add');
  const [adjustReason, setAdjustReason] = useState('مشاركة متميزة وتفاعل إيجابي في المحاضرة');

  useEffect(() => {
    if (ctxTrainees && ctxTrainees.length > 0) {
      const filtered = activeBranchId !== 'all' ? ctxTrainees.filter(t => t.branchId === activeBranchId) : ctxTrainees;
      setTrainees(filtered.slice().sort((a, b) => (b.points || 0) - (a.points || 0)));
      setIsLoading(false);
    }
  }, [ctxTrainees, activeBranchId]);

  useEffect(() => {
    if (ctxGroups && ctxGroups.length > 0) {
      setGroups(activeBranchId !== 'all' ? ctxGroups.filter(g => g.branchId === activeBranchId) : ctxGroups);
    }
  }, [ctxGroups, activeBranchId]);

  useEffect(() => {
    loadData();
  }, [activeBranchId, refreshKey]);

  const loadData = async () => {
    try {
      const txRes = await api.getPointTransactions().catch(() => []);
      setTransactions(txRes || []);
    } catch (err: any) {
      // soft
    }
  };

  const handleOpenAdjust = (t: Trainee) => {
    setActiveTrainee(t);
    setAdjustAmount(10);
    setAdjustType('add');
    setAdjustReason('مشاركة متميزة وتسليم المشروع العملي');
    setIsAdjustModalOpen(true);
  };

  const lastAwardGuardRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });

  const handleAddPoints = async (traineeId: string, points: number, reason: string) => {
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 2) {
      showToast('يرجى كتابة سبب واضح لمنح أو خصم النقاط قبل الحفظ', 'warning');
      return false;
    }
    const dedupKey = `${traineeId}:${points}:${cleanReason}`;
    const now = Date.now();
    if (lastAwardGuardRef.current.key === dedupKey && now - lastAwardGuardRef.current.ts < 4000) {
      showToast('تم منع تسجيل نفس حركة النقاط مرتين متتاليتين تلقائياً', 'info');
      return false;
    }
    lastAwardGuardRef.current = { key: dedupKey, ts: now };
    try {
      const ok = await addPointsOptimistic([traineeId], points, cleanReason);
      if (ok) {
        loadData();
      }
      return Boolean(ok);
    } catch (err: any) {
      showToast(err.message || 'فشل إضافة النقاط', 'error');
      return false;
    }
  };

  const handleQuickAdd = async (t: Trainee, pts: number, reasonText: string) => {
    await handleAddPoints(t.id, pts, reasonText);
  };

  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainee || adjustAmount <= 0) return;
    if (!adjustReason.trim() || adjustReason.trim().length < 2) {
      showToast('يرجى إدخال سبب التعديل (إضافة أو خصم) لتوثيقه في سجل النقاط', 'warning');
      return;
    }

    const points = adjustType === 'add' ? adjustAmount : -adjustAmount;
    const ok = await handleAddPoints(activeTrainee.id, points, adjustReason);
    if (ok) {
      setIsAdjustModalOpen(false);
    }
  };

  // Preset Reasons for Quick Awards
  const presetReasons = [
    { label: '🌟 مشاركة متميزة بالجلسة', points: 10, type: 'add' },
    { label: '🚀 تسليم المشروع البرمجي', points: 25, type: 'add' },
    { label: '⚡ الالتزام والانضباط المبكر', points: 15, type: 'add' },
    { label: '🤝 مساعدة زملائه بالمعمل', points: 15, type: 'add' },
    { label: '🏆 الحصول على العلامة الكاملة', points: 50, type: 'add' },
    { label: '⚠️ عدم الالتزام بقواعد المعمل', points: -10, type: 'deduct' },
  ];

  // Filter trainees by group, search, and badge category
  const filteredTrainees = useMemo(() => {
    return trainees.filter((t) => {
      const matchesSearch =
        t.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.code.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesGroup = selectedGroupFilter === 'all' || t.groupId === selectedGroupFilter;
      
      const pts = t.points || 0;
      let matchesBadge = true;
      if (badgeCategoryFilter === 'star') matchesBadge = pts >= 10 && pts < 50;
      else if (badgeCategoryFilter === 'hero') matchesBadge = pts >= 150;
      else if (badgeCategoryFilter === 'project') matchesBadge = pts >= 80;
      else if (badgeCategoryFilter === 'speed') matchesBadge = pts >= 50 && pts < 80;

      return matchesSearch && matchesGroup && matchesBadge;
    });
  }, [trainees, searchQuery, selectedGroupFilter, badgeCategoryFilter]);

  // Overall statistics
  const totalPointsAwarded = useMemo(() => {
    return trainees.reduce((sum, t) => sum + (t.points || 0), 0);
  }, [trainees]);

  const topScorer = filteredTrainees[0];

  return (
    <div className="space-y-6 select-none font-sans pb-10">
      {/* Dynamic Glass Top Header */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 md:p-6 backdrop-blur-xl shadow-sm dark:shadow-2xl transition-all">
        {/* Ambient background glow accents */}
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-amber-500/10 dark:bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-cyan-500/10 dark:bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 text-slate-950 shadow-md shadow-amber-500/30 transform hover:rotate-6 transition-all">
                <Trophy className="w-6 h-6 text-slate-950" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight flex items-center gap-2">
                  <span>لوحة المتصدرين ونظام الشارات والمكافآت الرقمية</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 font-mono">
                    Gamification 🏆
                  </span>
                </h2>
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  ترتيب أبطال المجموعات والجلسات اليومية والأسبوعية مع المؤثرات الصوتية وأوسمة التفوق
                </p>
              </div>
            </div>
          </div>

          {/* Stat Pills */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">إجمالي النقاط الممنوحة</span>
                <span className="text-sm font-black text-amber-600 dark:text-amber-300 font-mono">{totalPointsAwarded.toLocaleString()} نقطة</span>
              </div>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-500/20 border border-cyan-300 dark:border-cyan-500/40 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                <Users2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">المتدربون المسجلون</span>
                <span className="text-sm font-black text-cyan-700 dark:text-cyan-200 font-mono">{trainees.length} متدرب</span>
              </div>
            </div>

            <button
              onClick={() => loadData()}
              className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-all active:scale-95 shadow-xs cursor-pointer"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-amber-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Controls Bar: Group Filter, Timeframe & Search */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Group Selector */}
            <div className="relative">
              <select
                value={selectedGroupFilter}
                onChange={(e) => {
                  setSelectedGroupFilter(e.target.value);
                  saveActiveGroupId(e.target.value === 'all' ? 'all_branch' : e.target.value);
                }}
                className="appearance-none bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-500/60 rounded-2xl pr-4 pl-9 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-all cursor-pointer shadow-xs"
              >
                <option value="all">🌐 جميع المجموعات والجلسات</option>
                {buildStructuredGroupOptgroups(groups, ctxCourses).map((sec) => (
                  <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                    {sec.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        👥 {g.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            </div>

            {/* Timeframe Tabs */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs shadow-xs">
              <button
                onClick={() => setTimeframeFilter('all')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  timeframeFilter === 'all'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-md font-black scale-105'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                الترتيب العام 👑
              </button>
              <button
                onClick={() => setTimeframeFilter('today')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  timeframeFilter === 'today'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-md font-black scale-105'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                اليومي ⚡
              </button>
              <button
                onClick={() => setTimeframeFilter('weekly')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  timeframeFilter === 'weekly'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-md font-black scale-105'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                الأسبوعي 🏆
              </button>
              <button
                onClick={() => setTimeframeFilter('monthly')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  timeframeFilter === 'monthly'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-md font-black scale-105'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                الشهري 🌟
              </button>
            </div>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-2.5" />
            <input
              type="text"
              placeholder="بحث باسم الطالب أو الكود..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 hover:border-amber-500 rounded-2xl pr-10 pl-4 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pro Centers: Dual Social Studio & Live Ceremony Command Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Hub 1: Social Media & Facebook Publishing Studio */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900/90 via-indigo-950/95 to-slate-900 border-2 border-blue-400/80 p-5 md:p-6 shadow-md dark:shadow-[0_15px_40px_rgba(59,130,246,0.25)] backdrop-blur-xl group transition-all flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.2),transparent_60%)] pointer-events-none" />
          
          <div className="relative z-10 flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500 via-indigo-500 to-amber-400 border-2 border-white/40 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 shrink-0 transform group-hover:scale-105 group-hover:rotate-3 transition-all">
              <Share2 className="w-7 h-7 text-white" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-black bg-blue-500 text-white shadow font-mono">
                <span>📢 Social Studio Pro</span>
              </div>
              <h3 className="font-black text-base md:text-lg text-white leading-tight">
                استوديو النشر على فيسبوك وسوشيال ميديا 🚀
              </h3>
              <p className="text-xs text-blue-200/90 leading-relaxed">
                توليد ونشر بوستات وبطاقات تكريم الأبطال على فيسبوك وواتساب بدقة 4K مع نصوص تسويقية ذكية ومخصصة بضغطة زر واحدة!
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3 relative z-10">
            <span className="text-[11px] font-bold text-amber-300 font-mono flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              جاهز للنشر الفوري
            </span>

            <button
              type="button"
              onClick={() => setIsSocialStudioOpen(true)}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-500 via-indigo-600 to-blue-600 hover:from-blue-600 hover:to-indigo-700 text-white font-black text-xs shadow-lg shadow-blue-500/30 active:scale-95 transition-all flex items-center gap-2 cursor-pointer border border-blue-300/40"
            >
              <Share2 className="w-4 h-4" />
              <span>فتح استوديو النشر على فيسبوك 📢</span>
            </button>
          </div>
        </div>

        {/* Hub 2: Live Podium Ceremony */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/90 dark:via-slate-900/95 dark:to-indigo-950/90 border-2 border-amber-300 dark:border-amber-400/80 p-5 md:p-6 shadow-md dark:shadow-[0_15px_40px_rgba(245,158,11,0.25)] backdrop-blur-xl group transition-all flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.15),transparent_60%)] pointer-events-none" />
          
          <div className="relative z-10 flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 border-2 border-white flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/30 shrink-0 transform group-hover:scale-105 group-hover:rotate-3 transition-all">
              <PartyPopper className="w-7 h-7 text-slate-950" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 shadow font-mono">
                <span>🌟 حفل التتويج التفاعلي المباشر</span>
              </div>
              <h3 className="font-black text-base md:text-lg text-amber-900 dark:text-amber-100 leading-tight">
                منصة تكريم الأبطال ونجوم الجلسة 🏆
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                شاشة التتويج التفاعلية مع تصفيق الجماهير، إعلان المراكز الثلاثة، ألعاب نارية والمؤثرات الصوتية الاحتفالية!
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-amber-200 dark:border-slate-800 flex items-center justify-between gap-3 relative z-10">
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 font-mono flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" />
              عرض شاشة كاملة بالقاعة
            </span>

            <button
              type="button"
              onClick={() => setIsCeremonyOpen(true)}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-[0_4px_0_#b45309] hover:shadow-[0_2px_0_#b45309] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all flex items-center gap-2 cursor-pointer border border-yellow-300"
            >
              <Crown className="w-4 h-4 animate-bounce" />
              <span>بدء حفل نجوم الجلسة الآن 🏆</span>
            </button>
          </div>
        </div>

      </div>

      {/* 3D Interactive Badge Categories Showcase */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Badge 1: Daily Star */}
        <div
          onClick={() => setBadgeCategoryFilter(badgeCategoryFilter === 'star' ? 'all' : 'star')}
          className={`cursor-pointer p-4 rounded-2xl transition-all duration-300 border flex items-center gap-3.5 transform hover:-translate-y-1 hover:shadow-md ${
            badgeCategoryFilter === 'star'
              ? 'bg-amber-50 dark:bg-amber-500/25 border-amber-400 text-amber-900 dark:text-amber-200 shadow-xs ring-2 ring-amber-400/80 scale-[1.02]'
              : 'bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-amber-500/30 text-slate-800 dark:text-slate-200 shadow-xs'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center text-2xl shadow-md font-bold shrink-0">
            🌟
          </div>
          <div>
            <h4 className="font-black text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1">
              <span>نجم الحصة اليومي</span>
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">يُمنح للمتفاعل الأبرز في المعمل</p>
          </div>
        </div>

        {/* Badge 2: Weekly Hero */}
        <div
          onClick={() => setBadgeCategoryFilter(badgeCategoryFilter === 'hero' ? 'all' : 'hero')}
          className={`cursor-pointer p-4 rounded-2xl transition-all duration-300 border flex items-center gap-3.5 transform hover:-translate-y-1 hover:shadow-md ${
            badgeCategoryFilter === 'hero'
              ? 'bg-indigo-50 dark:bg-indigo-500/25 border-indigo-400 text-indigo-900 dark:text-indigo-200 shadow-xs ring-2 ring-indigo-400/80 scale-[1.02]'
              : 'bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-indigo-500/30 text-slate-800 dark:text-slate-200 shadow-xs'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-400 to-blue-600 text-white flex items-center justify-center text-2xl shadow-md font-bold shrink-0">
            🏆
          </div>
          <div>
            <h4 className="font-black text-xs text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
              <span>بطل الأسبوع الأسطوري</span>
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">أعلى نقاط تراكمية تخصصية</p>
          </div>
        </div>

        {/* Badge 3: Practical Projects */}
        <div
          onClick={() => setBadgeCategoryFilter(badgeCategoryFilter === 'project' ? 'all' : 'project')}
          className={`cursor-pointer p-4 rounded-2xl transition-all duration-300 border flex items-center gap-3.5 transform hover:-translate-y-1 hover:shadow-md ${
            badgeCategoryFilter === 'project'
              ? 'bg-emerald-50 dark:bg-emerald-500/25 border-emerald-400 text-emerald-900 dark:text-emerald-200 shadow-xs ring-2 ring-emerald-400/80 scale-[1.02]'
              : 'bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-emerald-500/30 text-slate-800 dark:text-slate-200 shadow-xs'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 flex items-center justify-center text-2xl shadow-md font-bold shrink-0">
            🎯
          </div>
          <div>
            <h4 className="font-black text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
              <span>إنجاز المشاريع البرمجية</span>
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">تسليم التطبيقات في الموعد</p>
          </div>
        </div>

        {/* Badge 4: Speed & Discipline */}
        <div
          onClick={() => setBadgeCategoryFilter(badgeCategoryFilter === 'speed' ? 'all' : 'speed')}
          className={`cursor-pointer p-4 rounded-2xl transition-all duration-300 border flex items-center gap-3.5 transform hover:-translate-y-1 hover:shadow-md ${
            badgeCategoryFilter === 'speed'
              ? 'bg-purple-50 dark:bg-purple-500/25 border-purple-400 text-purple-900 dark:text-purple-200 shadow-xs ring-2 ring-purple-400/80 scale-[1.02]'
              : 'bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-purple-500/30 text-slate-800 dark:text-slate-200 shadow-xs'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-400 to-fuchsia-600 text-white flex items-center justify-center text-2xl shadow-md font-bold shrink-0">
            ⚡
          </div>
          <div>
            <h4 className="font-black text-xs text-purple-700 dark:text-purple-300 flex items-center gap-1">
              <span>سرعة الإنجاز والانضباط</span>
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">مواعيد الدخول والأخلاق</p>
          </div>
        </div>
      </div>

      {/* 3D Vibrant Podium Cards for Top 3 Champions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
            <span>منصة المراكز الثلاثة الأولى (Top 3 Podium Champions)</span>
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            المحتل للقمة: {topScorer ? topScorer.fullName : 'جاري الفرز...'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filteredTrainees.slice(0, 3).map((t, index) => {
            // Rank 0 = 1st Place (Gold), Rank 1 = 2nd Place (Silver), Rank 2 = 3rd Place (Bronze)
            const isFirst = index === 0;
            const isSecond = index === 1;
            const isThird = index === 2;

            return (
              <div
                key={t.id}
                className={`relative overflow-hidden rounded-3xl p-6 transition-all duration-300 border-2 flex flex-col justify-between group transform hover:-translate-y-1.5 shadow-sm ${
                  isFirst
                    ? 'bg-gradient-to-b from-amber-50/80 via-white to-white dark:from-amber-500/30 dark:via-amber-600/20 dark:to-slate-900/95 border-amber-300 dark:border-amber-400 dark:shadow-[0_20px_50px_rgba(245,158,11,0.4)] ring-2 ring-amber-400/60'
                    : isSecond
                    ? 'bg-gradient-to-b from-cyan-50/80 via-white to-white dark:from-cyan-400/25 dark:via-slate-700/30 dark:to-slate-900/95 border-cyan-300 dark:border-cyan-400 dark:shadow-[0_15px_40px_rgba(6,182,212,0.35)]'
                    : 'bg-gradient-to-b from-orange-50/80 via-white to-white dark:from-orange-500/25 dark:via-amber-900/20 dark:to-slate-900/95 border-orange-300 dark:border-orange-400 dark:shadow-[0_15px_40px_rgba(249,115,22,0.35)]'
                }`}
              >
                {/* Background Ambient Glow */}
                <div
                  className={`absolute -top-12 -right-12 w-40 h-40 rounded-full blur-2xl pointer-events-none opacity-40 ${
                    isFirst ? 'bg-amber-400' : isSecond ? 'bg-cyan-400' : 'bg-orange-500'
                  }`}
                />

                {/* Header Rank Badge */}
                <div className="flex items-center justify-between mb-4 relative z-10">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-xs border ${
                      isFirst
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 border-white'
                        : isSecond
                        ? 'bg-gradient-to-r from-cyan-300 to-slate-200 text-slate-950 border-white'
                        : 'bg-gradient-to-r from-orange-400 to-amber-600 text-white border-white'
                    }`}
                  >
                    {isFirst ? (
                      <>
                        <Crown className="w-4 h-4 text-slate-950 animate-bounce" />
                        المركز الأول 🥇
                      </>
                    ) : isSecond ? (
                      <>
                        <Shield className="w-4 h-4 text-slate-950" />
                        المركز الثاني 🥈
                      </>
                    ) : (
                      <>
                        <Medal className="w-4 h-4 text-white" />
                        المركز الثالث 🥉
                      </>
                    )}
                  </span>

                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-950/70 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-xs">
                    كود: {t.code}
                  </span>
                </div>

                {/* Trainee Details */}
                <div className="flex items-center gap-4 my-2 relative z-10">
                  <div
                    className={`relative w-14 h-14 rounded-2xl overflow-hidden shrink-0 border-2 shadow-xs flex items-center justify-center ${
                      isFirst
                        ? 'border-amber-400 bg-amber-100 dark:bg-amber-950'
                        : isSecond
                        ? 'border-cyan-400 bg-cyan-100 dark:bg-slate-900'
                        : 'border-orange-400 bg-orange-100 dark:bg-amber-950'
                    }`}
                  >
                    <span className="text-xl font-black text-slate-800 dark:text-amber-300">{t.fullName.slice(0, 1)}</span>
                    {getResolvedTraineePhoto(t) && (
                      <img
                        src={getResolvedTraineePhoto(t)}
                        alt={t.fullName}
                        onError={handleTraineePhotoError}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <h3 className="font-black text-base md:text-lg text-slate-900 dark:text-slate-50 leading-tight">
                      {t.fullName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-300/80 font-medium">
                      {t.groupName || 'المجموعة التدريبية'}
                    </p>
                  </div>
                </div>

                {/* 3D Point Counter Box & Quick Actions */}
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-3 relative z-10">
                  <div
                    className={`px-4 py-2 rounded-2xl border text-center shadow-inner ${
                      isFirst
                        ? 'bg-amber-100/80 dark:bg-amber-950/90 border-amber-300 dark:border-amber-400/80 text-amber-900 dark:text-amber-300'
                        : isSecond
                        ? 'bg-cyan-100/80 dark:bg-cyan-950/90 border-cyan-300 dark:border-cyan-400/80 text-cyan-900 dark:text-cyan-200'
                        : 'bg-orange-100/80 dark:bg-orange-950/90 border-orange-300 dark:border-orange-400/80 text-orange-900 dark:text-orange-200'
                    }`}
                  >
                    <span className="text-2xl font-black font-mono block leading-none">
                      {t.points || 0}
                    </span>
                    <span className="text-[10px] font-bold opacity-80 mt-0.5 block">نقطة تميز</span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <button
                      type="button"
                      onClick={() => openPodiumCertificate(t, index)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black transition-all active:scale-95 shadow-xs cursor-pointer flex items-center gap-1 ${
                        isFirst
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-105 text-slate-950 border border-amber-400 shadow-amber-500/20'
                          : 'bg-purple-50 hover:bg-purple-100 dark:bg-purple-500/20 dark:hover:bg-purple-500/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40'
                      }`}
                      title="إصدار شهادة تقدير وتوثيق الرابط فوراً"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>{isFirst ? 'شهادة الأول 📜' : 'شهادة 📜'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSocialStudioOpen(true)}
                      className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-500/40 text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
                      title="نشر بطاقة هذا البطل على فيسبوك وسوشيال ميديا"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleQuickAdd(t, 10, 'مشاركة ممتازة في المعمل')}
                      className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
                      title="إضافة 10 نقاط سريعة"
                    >
                      +10 🌟
                    </button>
                    <button
                      onClick={() => handleOpenAdjust(t)}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
                    >
                      منح / تعديل
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Leaderboard Table Section */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-3xl shadow-sm dark:shadow-2xl overflow-hidden backdrop-blur-xl">
        <div className="p-4 md:p-5 border-b border-slate-200 dark:border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500 animate-bounce" />
            <h3 className="font-black text-sm md:text-base text-slate-900 dark:text-slate-100">
              جدول الترتيب الكامل والمتصدرين (حسب الفرز المحدد)
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono">
            إجمالي المعروض: {filteredTrainees.length} متدرب
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/90 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700/80 select-none">
              <tr>
                <th className="p-4 text-center">الترتيب</th>
                <th className="p-4">الكود</th>
                <th className="p-4">اسم المتدرب</th>
                <th className="p-4">المجموعة والفرع</th>
                <th className="p-4 text-center">الرصيد الكلي للنقاط</th>
                <th className="p-4 text-center">المستوى والشارة المستحقة</th>
                <th className="p-4 text-center">إجراء سريع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-800 dark:text-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    جاري تحميل ترتيب النقاط ومتصدرين المجموعات...
                  </td>
                </tr>
              ) : filteredTrainees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    لا يوجد متدربون مطابقون للبحث أو الفلتر المحدد.
                  </td>
                </tr>
              ) : (
                filteredTrainees.map((t, idx) => {
                  const points = t.points || 0;
                  const rank = idx + 1;

                  let badge = 'مبتدئ 🐣';
                  let badgeColor = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

                  if (points >= 150) {
                    badge = 'متألق أسطوري 🌟';
                    badgeColor = 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/50 shadow-xs';
                  } else if (points >= 80) {
                    badge = 'متقدم ذهبي 🏆';
                    badgeColor = 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/50 shadow-xs';
                  } else if (points >= 30) {
                    badge = 'نشط فضي 🥈';
                    badgeColor = 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/50 shadow-xs';
                  }

                  const isTop3 = rank <= 3;

                  return (
                    <tr
                      key={t.id}
                      className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                        isTop3 ? 'bg-amber-50/40 dark:bg-amber-500/5 font-semibold' : ''
                      }`}
                    >
                      <td className="p-4 text-center font-mono font-bold text-sm">
                        {rank === 1 ? (
                          <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-black shadow-xs">
                            🥇 #1
                          </span>
                        ) : rank === 2 ? (
                          <span className="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-300 text-slate-950 font-black shadow-xs">
                            🥈 #2
                          </span>
                        ) : rank === 3 ? (
                          <span className="px-2.5 py-1 rounded-full bg-orange-500 text-white font-black shadow-xs">
                            🥉 #3
                          </span>
                        ) : (
                          <span className="text-slate-400">#{rank}</span>
                        )}
                      </td>

                      <td className="p-4 font-mono font-bold text-amber-600 dark:text-amber-400">{t.code}</td>

                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-800 dark:text-amber-300 text-xs shadow-xs">
                            <span>{t.fullName.slice(0, 1)}</span>
                            {getResolvedTraineePhoto(t) && (
                              <img
                                src={getResolvedTraineePhoto(t)}
                                alt={t.fullName}
                                onError={handleTraineePhotoError}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block text-sm">
                              {t.fullName}
                            </span>
                            {t.parentPhone && (
                              <span className="text-[10px] text-slate-400 font-mono dir-ltr">
                                📞 {t.parentPhone}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-4 text-slate-700 dark:text-slate-300">
                        <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-medium">
                          {t.groupName || 'المجموعة الأساسية'}
                        </span>
                      </td>

                      <td className="p-4 text-center font-mono font-black text-amber-600 dark:text-amber-300 text-base">
                        {points}
                      </td>

                      <td className="p-4 text-center">
                        <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${badgeColor}`}>
                          {badge}
                        </span>
                      </td>

                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setIsSocialStudioOpen(true)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-500/40 text-[11px] font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                            title="نشر بطاقة الطالب على فيسبوك"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleQuickAdd(t, 10, 'مشاركة ممتازة بالجلسة')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 text-[11px] font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                            title="+10 نقاط"
                          >
                            +10 🌟
                          </button>
                          <button
                            onClick={() => handleOpenAdjust(t)}
                            className="px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 text-[11px] font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                          >
                            تعديل
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Points Modal */}
      {isAdjustModalOpen && activeTrainee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-md w-full p-6 text-slate-900 dark:text-slate-100 relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="font-black text-sm">تعديل نقاط المتدرب: {activeTrainee.fullName}</h3>
              </div>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjust} className="space-y-4 text-xs">
              {/* Add vs Deduct Toggle */}
              <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAdjustType('add')}
                  className={`py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    adjustType === 'add'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  منح نقاط إضافية (+)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('deduct')}
                  className={`py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    adjustType === 'deduct'
                      ? 'bg-rose-600 text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Minus className="w-4 h-4" />
                  خصم نقاط (-)
                </button>
              </div>

              {/* Presets Grid */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">نماذج أسباب جاهزة للسرعة:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {presetReasons.map((pr, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setAdjustReason(pr.label);
                        setAdjustAmount(Math.abs(pr.points));
                        setAdjustType(pr.type as 'add' | 'deduct');
                      }}
                      className="text-right p-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700/80 text-[11px] text-slate-800 dark:text-slate-200 truncate transition-all active:scale-95 cursor-pointer"
                    >
                      {pr.label} ({pr.points > 0 ? `+${pr.points}` : pr.points})
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">عدد النقاط *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-amber-500/80 rounded-2xl px-4 py-2.5 text-amber-600 dark:text-amber-300 font-mono font-black text-lg focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              {/* Reason Input */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">سبب التعديل بالتفصيل *</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-xl shadow-md shadow-amber-500/20 cursor-pointer"
                >
                  تأكيد وحفظ النقاط
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Ceremony Modal */}
      {isCeremonyOpen && (
        <SessionCeremonyModal
          trainees={trainees}
          groups={groups}
          initialGroupId={selectedGroupFilter !== 'all' ? selectedGroupFilter : undefined}
          initialAttendeesOnly={true}
          onClose={() => setIsCeremonyOpen(false)}
          onAwardBonus={(traineeId, points, reason) => {
            handleAddPoints(traineeId, points, reason);
          }}
        />
      )}

      {/* Social Media & Facebook Publishing Studio Modal */}
      {isSocialStudioOpen && (
        <SocialPublishingStudioModal
          trainees={trainees}
          groups={groups}
          initialGroupId={selectedGroupFilter !== 'all' ? selectedGroupFilter : undefined}
          onClose={() => setIsSocialStudioOpen(false)}
          onShowToast={showToast}
        />
      )}

      {/* Pre-filled Auto-Linked Excellence Certificate Modal */}
      {isCertModalOpen && (
        <LectureExcellenceCertificateModal
          isOpen={isCertModalOpen}
          onClose={() => {
            setIsCertModalOpen(false);
            setCertInitialData(undefined);
          }}
          initialData={certInitialData}
        />
      )}
    </div>
  );
};
