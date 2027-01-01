import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { audioService } from '../services/audioService';
import { 
  Users, BookOpen, Monitor, Shield, Globe, Wifi, 
  Sparkles, DollarSign, Activity, AlertTriangle, RefreshCw,
  TrendingUp, Calendar, Layers, MapPin, Building, CalendarCheck, Flame, 
  Receipt, PiggyBank, Download, Plus, Trophy, Award, Star, Medal, ArrowUpRight, CheckCircle2, Crown, X, Sparkle, Upload, Zap, Gamepad2, Landmark
} from 'lucide-react';
import { Trainee, Course, Group } from '../types';
import type { LectureCertificateInitialData } from '../components/LectureExcellenceCertificateModal';
import { getEffectiveCenterLogo, handleLogoError, getResolvedTraineePhoto } from '../utils/centerLogo';

const SessionCelebrationOverlay = lazy(() =>
  import('../components/SessionCelebrationOverlay').then((m) => ({ default: m.SessionCelebrationOverlay }))
);
const LectureExcellenceCertificateModal = lazy(() =>
  import('../components/LectureExcellenceCertificateModal').then((m) => ({ default: m.LectureExcellenceCertificateModal }))
);

interface DashboardViewProps {
  onNavigate: (view: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { 
    activeBranchId, 
    branches, 
    refreshKey, 
    settings, 
    showToast, 
    refreshAll, 
    isTrainerLabActive, 
    toggleTrainerLabSession, 
    selectedDate, 
    setSelectedDate, 
    showDateStatsModal, 
    setShowDateStatsModal,
    trainees: ctxTrainees,
    courses: ctxCourses,
    groups: ctxGroups
  } = useCenter();
  const [showRev, setShowRev] = useState(false);
  const [showExp, setShowExp] = useState(false);
  const [showTres, setShowTres] = useState(false);
  const [dateStatsData, setDateStatsData] = useState<any>(null);
  const [trainees, setTrainees] = useState<Trainee[]>(() => {
    const list = ctxTrainees || [];
    return activeBranchId !== 'all' ? list.filter(t => t.branchId === activeBranchId) : list;
  });
  const [courses, setCourses] = useState<Course[]>(() => ctxCourses || []);
  const [groups, setGroups] = useState<Group[]>(() => {
    const list = ctxGroups || [];
    return activeBranchId !== 'all' ? list.filter(g => g.branchId === activeBranchId) : list;
  });
  const [financeSummary, setFinanceSummary] = useState<any>(null);
  const [todayAttendanceCount, setTodayAttendanceCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(() => !ctxTrainees || ctxTrainees.length === 0);
  const [showHonorModal, setShowHonorModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [selectedTrainee, setSelectedTrainee] = useState<any>(null);
  const [persistentCelebration, setPersistentCelebration] = useState<any>(null);
  const [honorCertInitialData, setHonorCertInitialData] = useState<LectureCertificateInitialData | undefined>(undefined);
  const [isHonorCertOpen, setIsHonorCertOpen] = useState(false);

  const openHonorCertificate = (item: any, rankIdx: number) => {
    const trObj = trainees.find(t => t.id === item.id);
    const grp = groups.find(g => g.id === trObj?.groupId);
    const crs = courses.find(c => c.id === (trObj?.courseId || grp?.courseId) || c.name === item.course);
    setHonorCertInitialData({
      traineeId: trObj?.id || item.id,
      traineeName: item.name,
      traineeCode: item.code || trObj?.code,
      traineePhoto: item.avatar || getResolvedTraineePhoto(trObj),
      traineePhone: trObj?.phone,
      courseId: crs?.id || trObj?.courseId,
      courseName: crs?.name || item.course,
      groupId: grp?.id,
      groupName: grp?.name || item.group,
      whatsappGroupLink: grp?.whatsappGroupLink || (grp as any)?.whatsappLink,
      lectureTitle: rankIdx === 0 ? 'لوحة الشرف — المركز الأول 🥇' : 'لوحة شرف المتفوقين 🌟',
      awardTitle: rankIdx === 0 ? 'نجم التميز والمركز الأول 🥇🏆' : 'شهادة تقدير وتفوق 🌟📜',
      points: item.points || 30,
      stars: 5
    });
    setIsHonorCertOpen(true);
  };

  const displayRevenue = financeSummary?.cumulativeRevenue ?? financeSummary?.totalRevenue ?? 0;
  const displayExpenses = financeSummary?.cumulativeExpenses ?? financeSummary?.totalExpenses ?? 0;
  const displayTreasury = financeSummary?.cumulativeNetTreasury ?? financeSummary?.netTreasury ?? 0;

  const activeBranch = branches.find(b => b.id === activeBranchId);

  useEffect(() => {
    if (ctxTrainees && ctxTrainees.length > 0) {
      setTrainees(activeBranchId !== 'all' ? ctxTrainees.filter(t => t.branchId === activeBranchId) : ctxTrainees);
      setIsLoading(false);
    }
  }, [ctxTrainees, activeBranchId]);

  useEffect(() => {
    if (ctxCourses && ctxCourses.length > 0) setCourses(ctxCourses);
  }, [ctxCourses]);

  useEffect(() => {
    if (ctxGroups && ctxGroups.length > 0) {
      setGroups(activeBranchId !== 'all' ? ctxGroups.filter(g => g.branchId === activeBranchId) : ctxGroups);
    }
  }, [ctxGroups, activeBranchId]);

  useEffect(() => {
    fetchData();
  }, [activeBranchId, refreshKey, selectedDate]);

  const fetchData = async () => {
    try {
      const [fnRes, attRes] = await Promise.allSettled([
        api.getFinanceSummary(activeBranchId !== 'all' ? { branchId: activeBranchId } : {}),
        api.getAttendance({ date: selectedDate })
      ]);
      if (fnRes.status === 'fulfilled') setFinanceSummary(fnRes.value || null);
      if (attRes.status === 'fulfilled' && Array.isArray(attRes.value)) {
        const presentCount = attRes.value.filter((a: any) => a.status === 'present' || a.status === 'late').length;
        setTodayAttendanceCount(presentCount);
      } else {
        setTodayAttendanceCount(0);
      }
    } catch (err) {
      console.warn('Soft notification on load dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Real Honor roll / Stars of the week data synced directly with the database
  const honorTrainees = useMemo(() => {
    if (!Array.isArray(trainees) || trainees.length === 0) return [];
    
    // Sort trainees by points/stars descending
    const sorted = [...trainees].sort((a, b) => {
      const aAny = a as any;
      const bAny = b as any;
      const ptsA = Number(a.totalPoints || a.points || aAny.stats?.points || 0);
      const ptsB = Number(b.totalPoints || b.points || bAny.stats?.points || 0);
      if (ptsB !== ptsA) return ptsB - ptsA;
      const attA = Number(aAny.attendanceCount || 0);
      const attB = Number(bAny.attendanceCount || 0);
      return attB - attA;
    });

    return sorted.slice(0, 10).map((t, idx) => {
      const tAny = t as any;
      const points = Number(t.totalPoints || t.points || tAny.stats?.points || 0);
      const attCount = Number(tAny.attendanceCount || 0);
      const attTotal = Math.max(1, Number(tAny.totalAttendance || (attCount > 0 ? attCount : 1)));
      const attRate = Math.min(100, Math.round((attCount / attTotal) * 100));
      
      let grade = 'امتياز مرتفع 99%';
      if (attRate >= 90) grade = `امتياز ${attRate}%`;
      else if (attRate >= 80) grade = `جيد جداً ${attRate}%`;
      else if (attRate >= 70) grade = `جيد ${attRate}%`;
      else if (points > 0) grade = `نشط ${points} نقطة`;
      else grade = 'منتظم ومتميز';

      let badgeTitle = 'نجم الأسبوع 🌟';
      if (idx === 0) badgeTitle = 'المركز الأول 👑';
      else if (idx === 1) badgeTitle = 'نجم التميز ✨';
      else if (idx === 2) badgeTitle = 'المبدع المتألق 🚀';
      else if (idx === 3) badgeTitle = 'فارس التطبيق 💡';
      else badgeTitle = 'متفوق متميز ⭐';

      const tBadges = tAny.badges as Array<any> | undefined;

      return {
        id: t.id || `trainee_${idx}`,
        name: t.fullName || tAny.name || 'متدرب متميز',
        code: t.code || '',
        course: t.courseName || tAny.course || 'الدورة التدريبية',
        group: t.groupName || tAny.group || '',
        points: points,
        grade: grade,
        avatar: getResolvedTraineePhoto(t) || '',
        gender: t.gender || tAny.gender || 'male',
        badge: (tBadges && tBadges.length > 0) ? `${tBadges[0].title || tBadges[0].name || badgeTitle}` : badgeTitle,
        initial: ((t.fullName || tAny.name || 'ن').trim()).charAt(0)
      };
    });
  }, [trainees]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[500px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-bold text-cyan-400 font-mono">جاري تحميل واجهة النظام...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dir-rtl text-slate-900 dark:text-slate-100 font-sans max-w-7xl mx-auto min-h-full w-full flex flex-col justify-between p-1 sm:p-2 overflow-x-hidden relative isolate select-none">

      {/* SUBTLE CHEERFUL LOGO-INSPIRED & GEOMETRIC BACKGROUND (Harmonious in Light & Dark Modes) */}
      <div className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden rounded-3xl" aria-hidden="true">
        {/* Soft joyful ambient color washes */}
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-amber-300/20 dark:bg-amber-500/[0.06] blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-cyan-300/20 dark:bg-cyan-500/[0.06] blur-3xl" />
        <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-purple-300/15 dark:bg-purple-500/[0.05] blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-emerald-300/15 dark:bg-emerald-500/[0.04] blur-3xl" />

        {/* Subtle geometric sunburst & emblem arcs */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.38] dark:opacity-[0.16]"
          viewBox="0 0 1200 720"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <radialGradient id="nagahBgRingGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Large delicate concentric rings centered behind the main stage */}
          <circle cx="600" cy="355" r="245" stroke="url(#nagahBgRingGrad)" strokeWidth="1.5" strokeDasharray="6 10" />
          <circle cx="600" cy="355" r="340" stroke="url(#nagahBgRingGrad)" strokeWidth="1.2" strokeDasharray="3 12" />
          <circle cx="600" cy="355" r="445" stroke="url(#nagahBgRingGrad)" strokeWidth="1" />
          {/* Gentle cheerful corner diamonds & four-point stars */}
          <path d="M120 90 L126 104 L140 110 L126 116 L120 130 L114 116 L100 110 L114 104 Z" fill="#f59e0b" fillOpacity="0.22" />
          <path d="M1075 110 L1080 121 L1091 126 L1080 131 L1075 142 L1070 131 L1059 126 L1070 121 Z" fill="#8b5cf6" fillOpacity="0.22" />
          <path d="M180 585 L185 596 L196 601 L185 606 L180 617 L175 606 L164 601 L175 596 Z" fill="#10b981" fillOpacity="0.22" />
          <path d="M1035 565 L1041 579 L1055 585 L1041 591 L1035 605 L1029 591 L1015 585 L1029 579 Z" fill="#06b6d4" fillOpacity="0.22" />
          <circle cx="245" cy="180" r="4" fill="#f59e0b" fillOpacity="0.22" />
          <circle cx="955" cy="210" r="4.5" fill="#ec4899" fillOpacity="0.2" />
          <circle cx="290" cy="520" r="3.5" fill="#6366f1" fillOpacity="0.22" />
          <circle cx="920" cy="510" r="4" fill="#10b981" fillOpacity="0.22" />
        </svg>

        {/* Soft artistic center logo emblem echo in background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] flex items-center justify-center opacity-[0.045] dark:opacity-[0.055]">
          <img
            src={getEffectiveCenterLogo(settings?.logoUrl)}
            alt=""
            className="w-full h-full object-contain rounded-full blur-[0.5px]"
            onError={handleLogoError}
          />
        </div>
      </div>

      {/* 1. TOP SECTION: STARS OF THE WEEK HONOR BAR (Responsive across Mobile/Tablet/Desktop) */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2.5 mb-1.5 shrink-0 select-none">
        
        {/* Titles Row on Mobile (Split cleanly side-by-side) */}
        <div className="flex items-center justify-between gap-2 sm:contents">
          <button
            type="button"
            onClick={() => setShowHonorModal(true)}
            className="sm:order-1 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer hover:scale-[1.02] transition-all border whitespace-nowrap
              bg-gradient-to-br from-amber-50 via-amber-100/80 to-yellow-50 border-amber-300/90 text-amber-900 shadow-[0_2px_0_0_rgba(245,158,11,0.22),0_6px_14px_-6px_rgba(245,158,11,0.3)]
              dark:bg-none dark:bg-[#0f172a]/90 dark:border-amber-500/70 dark:text-amber-300 dark:shadow-none"
            title="لوحة الشرف"
          >
            <span>👑</span>
            <span>نجوم الأسبوع</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHonorModal(true)}
            className="sm:order-3 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer hover:scale-[1.02] transition-all border whitespace-nowrap
              bg-gradient-to-br from-purple-50 via-fuchsia-50/90 to-violet-100/70 border-purple-300/90 text-purple-900 shadow-[0_2px_0_0_rgba(168,85,247,0.22),0_6px_14px_-6px_rgba(168,85,247,0.3)]
              dark:bg-none dark:bg-[#0f172a]/90 dark:border-purple-500/70 dark:text-purple-300 dark:shadow-none"
            title="تكريم المتميزين"
          >
            <span>✨</span>
            <span>دمتم متألقين</span>
          </button>
        </div>

        {/* Center 3 compact contained trainee cards (zero overlap, clean scaling) */}
        <div className="sm:order-2 w-full sm:flex-1 grid grid-cols-3 gap-1.5 sm:gap-2.5 max-w-3xl mx-auto min-w-0">
          {honorTrainees.length === 0 ? (
            <div className="col-span-3 text-center text-[11px] font-bold text-amber-900 dark:text-amber-200 py-1.5">
              لوحة شرف المتفوقين
            </div>
          ) : (
            honorTrainees.slice(0, 3).map((trainee, idx) => {
              const cardStyles = idx === 0
                ? "border-amber-300/90 bg-gradient-to-br from-amber-50/95 via-white to-yellow-50/85 shadow-[0_2px_0_0_rgba(245,158,11,0.2),0_6px_14px_-6px_rgba(245,158,11,0.26)] dark:bg-none dark:bg-[#0f172a]/90 dark:border-amber-500/80 dark:shadow-none"
                : idx === 1
                ? "border-sky-300/90 bg-gradient-to-br from-sky-50/95 via-white to-cyan-50/85 shadow-[0_2px_0_0_rgba(14,165,233,0.2),0_6px_14px_-6px_rgba(14,165,233,0.26)] dark:bg-none dark:bg-[#0f172a]/90 dark:border-cyan-400/80 dark:shadow-none"
                : "border-purple-300/90 bg-gradient-to-br from-purple-50/95 via-white to-fuchsia-50/85 shadow-[0_2px_0_0_rgba(168,85,247,0.2),0_6px_14px_-6px_rgba(168,85,247,0.26)] dark:bg-none dark:bg-[#0f172a]/90 dark:border-purple-500/80 dark:shadow-none";

              const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
              const pointsColor = idx === 0
                ? "text-amber-700 dark:text-amber-300"
                : idx === 1
                ? "text-sky-700 dark:text-cyan-300"
                : "text-purple-700 dark:text-purple-300";

              return (
                <div 
                  key={trainee.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTrainee(trainee);
                    setShowCelebration(true);
                    audioService.playChime([523, 659, 783, 1046, 1318]);
                  }}
                  className={`w-full px-1.5 sm:px-2.5 py-1.5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-1.5 hover:scale-[1.02] transition-all cursor-pointer min-w-0 overflow-hidden ${cardStyles}`}
                >
                  <div className="flex items-center gap-1 min-w-0 w-full sm:w-auto justify-center sm:justify-start">
                    <span className="text-xs shrink-0">{rankIcon}</span>
                    <span className="text-[10px] sm:text-xs font-bold text-slate-900 dark:text-white truncate">
                      {(() => {
                        const words = String(trainee.name || '').trim().split(/\s+/).filter(Boolean);
                        return (
                          <>
                            <span className="sm:hidden">{words.slice(0, 2).join(' ')}</span>
                            <span className="hidden sm:inline">{words.slice(0, 4).join(' ')}</span>
                          </>
                        );
                      })()}
                    </span>
                  </div>
                  <span className={`text-[10px] sm:text-[11px] font-mono tabular-nums font-black shrink-0 ${pointsColor}`}>
                    {trainee.points}★
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. MAIN 3-COLUMN LAYOUT: LEFT (FINANCE), CENTER (LOGO ORBIT STAGE), RIGHT (METRICS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-2.5 items-center flex-1 my-auto">
        
        {/* LEFT COLUMN: 5 FINANCIAL & SYSTEM CARDS (Light Mode: Soft 3D Glowing Tinted Cards | Dark Mode: Preserved As-Is) */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-1.5 lg:gap-2 order-2 lg:order-1 min-w-0">

          {/* Revenue Card */}
          <div
            className="w-full min-w-0 text-right bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/90 dark:from-emerald-950/80 dark:via-slate-900/95 dark:to-teal-950/60 p-2 rounded-2xl border border-emerald-300/90 dark:border-emerald-500/55 hover:border-emerald-500 dark:hover:border-emerald-400 flex flex-col justify-between gap-0.5 relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(16,185,129,0.22),0_10px_22px_-8px_rgba(16,185,129,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(16,185,129,0.28),0_14px_26px_-8px_rgba(16,185,129,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(16,185,129,0.22),0_10px_24px_-10px_rgba(16,185,129,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(16,185,129,0.3),0_14px_28px_-8px_rgba(16,185,129,0.55)] cursor-pointer"
            onClick={() => onNavigate('finance')}
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-emerald-300/30 dark:bg-emerald-500/20 blur-xl group-hover:bg-emerald-300/45 dark:group-hover:bg-emerald-400/30 transition-colors" />
            <div className="flex items-center justify-between gap-1 min-w-0 relative">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 bg-emerald-100/90 dark:bg-emerald-500/25 rounded-lg text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/40 shrink-0 shadow-2xs">
                  <Building className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  الإيرادات
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRev(!showRev);
                }}
                className="w-5 h-5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/40 text-[10px] flex items-center justify-center shrink-0 cursor-pointer"
                title={showRev ? 'إخفاء الأرقام' : 'إظهار الأرقام'}
              >
                {showRev ? '👁️' : '🔒'}
              </button>
            </div>
            <div className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-300 font-mono tabular-nums truncate relative">
              {showRev ? (
                <span>{displayRevenue.toLocaleString()} ج.م</span>
              ) : (
                <span dir="ltr" className="tracking-widest opacity-60 font-sans">••••••</span>
              )}
            </div>
            <div className="text-[9px] text-emerald-900/65 dark:text-emerald-200/65 font-medium truncate relative">
              {showRev ? `هذا الشهر: ${(financeSummary?.currentMonthRevenue || 0).toLocaleString()} ج.م` : 'مخفي لحماية الخصوصية'}
            </div>
          </div>

          {/* Expenses Card */}
          <div
            className="w-full min-w-0 text-right bg-gradient-to-br from-rose-50/95 via-white to-pink-50/90 dark:from-rose-950/80 dark:via-slate-900/95 dark:to-pink-950/60 p-2.5 rounded-2xl border border-rose-300/90 dark:border-rose-500/55 hover:border-rose-500 dark:hover:border-rose-400 flex flex-col justify-between gap-1 relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(244,63,94,0.22),0_10px_22px_-8px_rgba(244,63,94,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(244,63,94,0.28),0_14px_26px_-8px_rgba(244,63,94,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(244,63,94,0.22),0_10px_24px_-10px_rgba(244,63,94,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(244,63,94,0.3),0_14px_28px_-8px_rgba(244,63,94,0.55)] cursor-pointer"
            onClick={() => onNavigate('expenses')}
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-rose-300/30 dark:bg-rose-500/20 blur-xl group-hover:bg-rose-300/45 dark:group-hover:bg-rose-400/30 transition-colors" />
            <div className="flex items-center justify-between gap-1 min-w-0 relative">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 bg-rose-100/90 dark:bg-rose-500/25 rounded-lg text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/40 shrink-0 shadow-2xs">
                  <Receipt className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  المصروفات
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowExp(!showExp);
                }}
                className="w-5 h-5 rounded-full bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-[10px] flex items-center justify-center shrink-0 cursor-pointer"
                title={showExp ? 'إخفاء الأرقام' : 'إظهار الأرقام'}
              >
                {showExp ? '👁️' : '🔒'}
              </button>
            </div>
            <div className="text-xs sm:text-sm font-black text-rose-700 dark:text-rose-300 font-mono tabular-nums truncate relative">
              {showExp ? (
                <span>{displayExpenses.toLocaleString()} ج.م</span>
              ) : (
                <span dir="ltr" className="tracking-widest opacity-60 font-sans">••••••</span>
              )}
            </div>
            <div className="text-[9px] text-rose-900/65 dark:text-rose-200/65 font-medium truncate relative">
              {showExp ? `هذا الشهر: ${(financeSummary?.currentMonthExpenses || 0).toLocaleString()} ج.م` : 'مخفي لحماية الخصوصية'}
            </div>
          </div>

          {/* Treasury Card */}
          <div
            className="w-full min-w-0 text-right bg-gradient-to-br from-amber-50/95 via-white to-yellow-50/90 dark:from-amber-950/80 dark:via-slate-900/95 dark:to-orange-950/60 p-2.5 rounded-2xl border border-amber-300/90 dark:border-amber-500/55 hover:border-amber-500 dark:hover:border-amber-400 flex flex-col justify-between gap-1 relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(245,158,11,0.22),0_10px_22px_-8px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(245,158,11,0.28),0_14px_26px_-8px_rgba(245,158,11,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(245,158,11,0.22),0_10px_24px_-10px_rgba(245,158,11,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(245,158,11,0.3),0_14px_28px_-8px_rgba(245,158,11,0.55)] cursor-pointer"
            onClick={() => onNavigate('finance')}
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-amber-300/30 dark:bg-amber-500/20 blur-xl group-hover:bg-amber-300/45 dark:group-hover:bg-amber-400/30 transition-colors" />
            <div className="flex items-center justify-between gap-1 min-w-0 relative">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 bg-amber-100/90 dark:bg-amber-500/25 rounded-lg text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/40 shrink-0 shadow-2xs">
                  <PiggyBank className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  الخزينة
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTres(!showTres);
                }}
                className="w-5 h-5 rounded-full bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 text-[10px] flex items-center justify-center shrink-0 cursor-pointer"
                title={showTres ? 'إخفاء الأرقام' : 'إظهار الأرقام'}
              >
                {showTres ? '👁️' : '🔒'}
              </button>
            </div>
            <div className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-300 font-mono tabular-nums truncate relative">
              {showTres ? (
                <span>{displayTreasury.toLocaleString()} ج.م</span>
              ) : (
                <span dir="ltr" className="tracking-widest opacity-60 font-sans">••••••</span>
              )}
            </div>
            <div className="text-[9px] text-amber-900/65 dark:text-amber-200/65 font-medium truncate relative">
              {showTres ? 'السيولة المتاحة بالخزنة' : 'الرصيد محمي — اضغط 🔒 للعرض'}
            </div>
          </div>

          {/* Discipline Card */}
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="w-full text-right bg-gradient-to-br from-cyan-50/95 via-white to-sky-50/90 dark:from-cyan-950/80 dark:via-slate-900/95 dark:to-sky-950/60 p-2 sm:p-2.5 rounded-2xl border border-cyan-300/90 dark:border-cyan-500/55 hover:border-cyan-500 dark:hover:border-cyan-400 flex items-center justify-between h-[68px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(6,182,212,0.22),0_10px_22px_-8px_rgba(6,182,212,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(6,182,212,0.28),0_14px_26px_-8px_rgba(6,182,212,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(6,182,212,0.22),0_10px_24px_-10px_rgba(6,182,212,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(6,182,212,0.3),0_14px_28px_-8px_rgba(6,182,212,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-cyan-300/30 dark:bg-cyan-500/20 blur-xl group-hover:bg-cyan-300/45 dark:group-hover:bg-cyan-400/30 transition-colors" />
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path className="text-cyan-100 dark:text-slate-800" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path className="text-cyan-600 dark:text-cyan-400" strokeDasharray="98, 100" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              </svg>
              <span className="absolute text-[9px] sm:text-[10px] font-black text-cyan-800 dark:text-white font-mono tabular-nums">98%</span>
            </div>
            <div className="flex-1 mr-2 flex flex-col justify-center min-w-0 relative">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">الانضباط العام</span>
                <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 animate-pulse shrink-0" />
              </div>
              <div className="w-full h-1.5 bg-cyan-100/80 dark:bg-slate-950 rounded-full overflow-hidden flex items-center">
                <div className="w-full h-full bg-gradient-to-r from-sky-500 to-blue-600 rounded-full"></div>
              </div>
            </div>
          </button>

          {/* Branches Card */}
          <button
            type="button"
            onClick={() => onNavigate('branches')}
            className="col-span-2 lg:col-span-1 w-full text-right bg-gradient-to-br from-purple-50/95 via-white to-violet-50/90 dark:from-purple-950/80 dark:via-slate-900/95 dark:to-indigo-950/60 p-2.5 sm:p-3 rounded-2xl border border-purple-300/90 dark:border-purple-500/55 hover:border-purple-500 dark:hover:border-purple-400 flex items-center justify-between h-[64px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(168,85,247,0.22),0_10px_22px_-8px_rgba(168,85,247,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(168,85,247,0.28),0_14px_26px_-8px_rgba(168,85,247,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(168,85,247,0.22),0_10px_24px_-10px_rgba(168,85,247,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(168,85,247,0.3),0_14px_28px_-8px_rgba(168,85,247,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-purple-300/30 dark:bg-purple-500/20 blur-xl group-hover:bg-purple-300/45 dark:group-hover:bg-purple-400/30 transition-colors" />
            <div className="relative">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">الفروع والمقرات</div>
              <div className="text-sm font-black text-purple-700 dark:text-purple-300 font-mono tabular-nums mt-0.5">{branches.length || 2} فرع نشط</div>
            </div>
            <div className="p-2 bg-purple-100/90 dark:bg-purple-500/25 rounded-xl text-purple-700 dark:text-purple-300 border border-purple-300/90 dark:border-purple-500/45 relative shadow-2xs">
              <MapPin className="w-4 h-4" />
            </div>
          </button>

        </div>

        {/* CENTER COLUMN: 3D CYBER SHIELD LOGO STAGE */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center relative py-1 order-1 lg:order-2">

          {/* Ambient Royal Purple & Gold Aura */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 sm:w-80 h-64 sm:h-80 bg-gradient-to-r from-purple-500/15 via-amber-500/20 to-purple-600/15 rounded-full blur-3xl pointer-events-none"></div>

          {/* 3D Floor Shadow */}
          <div className="absolute top-[165px] sm:top-[200px] left-1/2 -translate-x-1/2 w-40 sm:w-48 h-8 bg-amber-500/20 rounded-full blur-xl pointer-events-none transform scale-y-50"></div>

          {/* Futuristic 3D Cyber Shield Framework & Orbit Stage */}
          <div className="flex flex-col items-center justify-center relative w-full h-[240px] sm:h-[290px] xl:h-[320px]">
            
            {/* Outer Rotating Cyber Rings */}
            <div className="absolute inset-0 m-auto w-[186px] h-[186px] sm:w-[235px] sm:h-[235px] xl:w-[270px] xl:h-[270px] rounded-full border-2 border-purple-400/40 dark:border-cyan-400/40 border-dashed animate-[spin_90s_linear_infinite] pointer-events-none"></div>
            <div className="absolute inset-0 m-auto w-[146px] h-[146px] sm:w-[185px] sm:h-[185px] xl:w-[210px] xl:h-[210px] rounded-full border border-amber-400/50 dark:border-amber-400/45 border-dashed animate-[spin_60s_linear_infinite_reverse] pointer-events-none"></div>

            {/* Central 3D Elevated Circular Logo Shield Frame */}
            <label 
              htmlFor="logo-file-input"
              className="relative z-20 w-32 h-32 sm:w-40 sm:h-40 xl:w-48 xl:h-48 rounded-full bg-gradient-to-b from-purple-100 via-white to-amber-50 dark:from-[#1e293b] dark:via-[#0f172a] dark:to-[#090d16] p-2 sm:p-3 shadow-2xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.9),0_0_60px_rgba(245,158,11,0.35)] border-[3px] sm:border-4 border-amber-400 ring-4 sm:ring-8 ring-amber-500/30 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 transform hover:scale-105 group"
              title="اضغط هنا مباشرة لتغيير شعار المركز"
            >
              <input 
                 id="logo-file-input"
                 type="file" 
                 className="hidden" 
                 accept="image/*" 
                 onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onloadend = async () => {
                       try {
                          const base64 = reader.result as string;
                          try {
                            localStorage.setItem('nagah_custom_logo', base64);
                            localStorage.setItem('nagah_center_logo', base64);
                            window.dispatchEvent(new CustomEvent('nagah_logo_updated', { detail: base64 }));
                          } catch {}
                          await api.updateSettings({ logoUrl: base64 });
                          showToast('تم تحديث الشعار بنجاح في كافة الأنظمة والشهادات والكارنيهات 🎉', 'success');
                          refreshAll();
                       } catch (err) {
                          showToast('فشل تحديث الشعار', 'error');
                       }
                    };
                    reader.readAsDataURL(file);
                 }} 
               />

              <div className="w-full h-full rounded-full bg-white dark:bg-[#0c1020] border-[3px] sm:border-4 border-amber-400 p-1.5 sm:p-2 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
                <img 
                  src={getEffectiveCenterLogo(settings?.logoUrl)} 
                  alt={settings?.centerName || "Center Logo"} 
                  className="w-full h-full rounded-full object-contain filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.25)] group-hover:scale-105 transition-transform" 
                  onError={handleLogoError}
                />
                <div className="absolute inset-0 bg-purple-950/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-amber-300 p-2 text-center rounded-full backdrop-blur-xs">
                  <Upload className="w-5 h-5 sm:w-6 sm:h-6 mb-1 animate-bounce text-amber-400" />
                  <span className="text-[10px] sm:text-[11px] font-black tracking-wide">تغيير الشعار</span>
                </div>
              </div>
            </label>

            {/* 6 ORBIT NODE PLANETS WITH UNIFIED DIMENSIONS & ROYAL GLOWING HIGHLIGHTS */}
            <button
              type="button"
              onClick={() => onNavigate('trainees')}
              className="absolute -top-1 sm:top-0 xl:top-1 left-1/2 -translate-x-1/2 z-10 w-[90px] sm:w-24 xl:w-28 bg-gradient-to-b from-purple-50 via-white to-purple-100/70 dark:bg-none dark:bg-slate-900/95 backdrop-blur-md border-2 border-purple-500 text-purple-900 dark:text-purple-200 py-1 sm:py-1.5 rounded-full text-[11px] xl:text-xs font-black shadow-[0_3px_0_0_rgba(168,85,247,0.3),0_0_20px_rgba(168,85,247,0.32)] dark:shadow-[0_0_20px_rgba(168,85,247,0.35)] ring-2 ring-purple-400/50 flex items-center justify-center gap-1 sm:gap-1.5 transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(168,85,247,0.6)] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-600 dark:text-purple-400 animate-pulse shrink-0" />
              <span>المتدربون</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="absolute top-10 sm:top-12 xl:top-14 right-1 sm:right-2 xl:right-6 z-10 w-[90px] sm:w-24 xl:w-28 bg-gradient-to-b from-amber-50 via-white to-amber-100/70 dark:bg-none dark:bg-slate-900/95 backdrop-blur-md border-2 border-amber-500 text-amber-900 dark:text-amber-200 py-1 sm:py-1.5 rounded-full text-[11px] xl:text-xs font-black shadow-[0_3px_0_0_rgba(245,158,11,0.3),0_0_20px_rgba(245,158,11,0.32)] dark:shadow-[0_0_20px_rgba(245,158,11,0.35)] ring-2 ring-amber-400/50 flex items-center justify-center gap-1 sm:gap-1.5 transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(245,158,11,0.6)] cursor-pointer whitespace-nowrap"
            >
              <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
              <span>الإعدادات</span>
            </button>

            <button
              type="button"
              onClick={() => {
                try { sessionStorage.setItem('nagah_scroll_to_labs', '1'); } catch {}
                onNavigate('branches');
              }}
              className="absolute bottom-10 sm:bottom-12 xl:bottom-14 right-1 sm:right-2 xl:right-6 z-10 w-[90px] sm:w-24 xl:w-28 bg-gradient-to-b from-purple-50 via-white to-purple-100/70 dark:bg-none dark:bg-slate-900/95 backdrop-blur-md border-2 border-purple-500 text-purple-900 dark:text-purple-200 py-1 sm:py-1.5 rounded-full text-[11px] xl:text-xs font-black shadow-[0_3px_0_0_rgba(168,85,247,0.3),0_0_20px_rgba(168,85,247,0.32)] dark:shadow-[0_0_20px_rgba(168,85,247,0.35)] ring-2 ring-purple-400/50 flex items-center justify-center gap-1 sm:gap-1.5 transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(168,85,247,0.6)] cursor-pointer whitespace-nowrap"
              title="فتح المعامل وأجهزة الطلاب"
            >
              <Monitor className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>المعامل</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="absolute -bottom-1 sm:bottom-0 xl:bottom-1 left-1/2 -translate-x-1/2 z-10 w-[90px] sm:w-24 xl:w-28 bg-gradient-to-b from-emerald-50 via-white to-emerald-100/70 dark:bg-none dark:bg-slate-900/95 backdrop-blur-md border-2 border-emerald-500 text-emerald-900 dark:text-emerald-200 py-1 sm:py-1.5 rounded-full text-[11px] xl:text-xs font-black shadow-[0_3px_0_0_rgba(16,185,129,0.3),0_0_20px_rgba(16,185,129,0.32)] dark:shadow-[0_0_20px_rgba(160,185,129,0.35)] ring-2 ring-emerald-400/50 flex items-center justify-center gap-1 sm:gap-1.5 transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(16,185,129,0.6)] cursor-pointer whitespace-nowrap"
            >
              <DollarSign className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse shrink-0" />
              <span>الماليّة</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="absolute bottom-10 sm:bottom-12 xl:bottom-14 left-1 sm:left-2 xl:left-6 z-10 w-[90px] sm:w-24 xl:w-28 bg-gradient-to-b from-rose-50 via-white to-rose-100/70 dark:bg-none dark:bg-slate-900/95 backdrop-blur-md border-2 border-rose-500 text-rose-900 dark:text-rose-200 py-1 sm:py-1.5 rounded-full text-[11px] xl:text-xs font-black shadow-[0_3px_0_0_rgba(244,63,94,0.3),0_0_20px_rgba(244,63,94,0.32)] dark:shadow-[0_0_20px_rgba(244,63,94,0.35)] ring-2 ring-rose-400/50 flex items-center justify-center gap-1 sm:gap-1.5 transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(244,63,94,0.6)] cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-600 dark:text-rose-400 animate-pulse shrink-0" />
              <span>الشهادات</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('interactive')}
              className="absolute top-10 sm:top-12 xl:top-14 left-1 sm:left-2 xl:left-6 z-10 w-[90px] sm:w-24 xl:w-28 bg-gradient-to-b from-cyan-50 via-white to-cyan-100/70 dark:bg-none dark:bg-slate-900/95 backdrop-blur-md border-2 border-cyan-500 text-cyan-900 dark:text-cyan-200 py-1 sm:py-1.5 rounded-full text-[11px] xl:text-xs font-black shadow-[0_3px_0_0_rgba(6,182,212,0.3),0_0_20px_rgba(6,182,212,0.32)] dark:shadow-[0_0_20px_rgba(6,182,212,0.35)] ring-2 ring-cyan-400/50 flex items-center justify-center gap-1 sm:gap-1.5 transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] cursor-pointer whitespace-nowrap"
              title="الجلسات التفاعلية وتحديات المعمل"
            >
              <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-600 dark:text-cyan-400 animate-pulse shrink-0" />
              <span>الجلسات</span>
            </button>

          </div>

          {/* Center Title Box */}
          <div className="text-center mt-1.5 sm:mt-2 relative z-10 w-full flex flex-col items-center justify-center px-1">
            <div className="inline-flex items-center gap-2 sm:gap-3 px-3.5 sm:px-6 py-1.5 sm:py-2 rounded-2xl bg-gradient-to-b from-amber-50/90 via-white/95 to-amber-50/70 dark:bg-gradient-to-b dark:from-[#111827]/90 dark:via-[#0f172a]/90 dark:to-[#070b14]/90 border-2 border-amber-400/80 shadow-[0_3px_0_0_rgba(245,158,11,0.22),0_10px_24px_-6px_rgba(245,158,11,0.28),inset_0_1px_1px_rgba(255,255,255,0.95)] dark:shadow-[0_0_20px_rgba(245,158,11,0.25)] backdrop-blur-xl max-w-full">
              <div className="p-1 sm:p-1.5 bg-amber-100 dark:bg-amber-500/20 rounded-xl text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 shrink-0">
                <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-300 animate-pulse" />
              </div>
              <h2 className="text-xs sm:text-base xl:text-xl font-black text-slate-900 dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-r dark:from-amber-200 dark:via-white dark:to-amber-200 tracking-wide font-sans truncate">
                {settings?.centerName || 'مركز النجاح للتدريب والاستشارات'}
              </h2>
              <div className="p-1 sm:p-1.5 bg-amber-100 dark:bg-amber-500/20 rounded-xl text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 shrink-0">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-300 animate-pulse" />
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: 5 METRICS CARDS (Light Mode: Soft 3D Glowing Tinted Cards | Dark Mode: Preserved As-Is) */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-1.5 lg:gap-2 order-3">
          
          {/* Card 1: Total Trainees */}
          <button
            type="button"
            onClick={() => onNavigate('trainees')}
            className="w-full text-right bg-gradient-to-br from-sky-50/95 via-white to-cyan-50/90 dark:from-cyan-950/80 dark:via-slate-900/95 dark:to-sky-950/60 p-2.5 sm:p-3 rounded-2xl border border-cyan-300/90 dark:border-cyan-500/55 hover:border-cyan-500 dark:hover:border-cyan-400 flex flex-col justify-between h-[68px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(6,182,212,0.22),0_10px_22px_-8px_rgba(6,182,212,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(6,182,212,0.28),0_14px_26px_-8px_rgba(6,182,212,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(6,182,212,0.22),0_10px_24px_-10px_rgba(6,182,212,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(6,182,212,0.3),0_14px_28px_-8px_rgba(6,182,212,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-cyan-300/30 dark:bg-cyan-500/20 blur-xl group-hover:bg-cyan-300/45 dark:group-hover:bg-cyan-400/30 transition-colors" />
            <div className="flex items-center justify-between relative">
              <div className="flex items-center gap-1.5">
                <div className="p-1 bg-cyan-100/90 dark:bg-cyan-500/25 rounded-lg text-cyan-700 dark:text-cyan-300 border border-cyan-300/90 dark:border-cyan-500/45 shadow-2xs">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">إجمالي المتدربين</span>
              </div>
              <span className="text-lg font-black text-cyan-700 dark:text-cyan-300 font-mono tabular-nums">
                {trainees.length}
              </span>
            </div>
            <div className="w-full h-4 mt-1 flex items-center overflow-hidden relative">
              <svg className="w-full h-full text-cyan-600 dark:text-cyan-400 opacity-80" viewBox="0 0 100 25" fill="none">
                <path d="M0 15 Q 15 5, 30 18 T 60 8 T 90 20 L 100 12" stroke="currentColor" strokeWidth="2" fill="none" />
                <circle cx="30" cy="18" r="2" fill="#06b6d4" />
                <circle cx="60" cy="8" r="2" fill="#06b6d4" />
                <circle cx="90" cy="20" r="2" fill="#06b6d4" />
              </svg>
            </div>
          </button>

          {/* Card 2: Today Attendance */}
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="w-full text-right bg-gradient-to-br from-fuchsia-50/90 via-white to-purple-50/90 dark:from-purple-950/80 dark:via-slate-900/95 dark:to-fuchsia-950/60 p-2.5 sm:p-3 rounded-2xl border border-purple-300/90 dark:border-purple-500/55 hover:border-purple-500 dark:hover:border-purple-400 flex flex-col justify-between h-[68px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(168,85,247,0.22),0_10px_22px_-8px_rgba(168,85,247,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(168,85,247,0.28),0_14px_26px_-8px_rgba(168,85,247,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(168,85,247,0.22),0_10px_24px_-10px_rgba(168,85,247,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(168,85,247,0.3),0_14px_28px_-8px_rgba(168,85,247,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-purple-300/30 dark:bg-purple-500/20 blur-xl group-hover:bg-purple-300/45 dark:group-hover:bg-purple-400/30 transition-colors" />
            <div className="flex items-center justify-between relative">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 bg-purple-100/90 dark:bg-purple-500/25 rounded-lg text-purple-700 dark:text-purple-300 border border-purple-300/90 dark:border-purple-500/45 shrink-0 shadow-2xs">
                  <CalendarCheck className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">حضور اليوم</span>
              </div>
              <span className="text-base sm:text-lg font-black text-purple-700 dark:text-purple-300 font-mono tabular-nums">
                {todayAttendanceCount}
              </span>
            </div>
            <div className="w-full bg-purple-100/80 dark:bg-slate-950 h-1.5 rounded-full overflow-hidden mt-2 border border-purple-200 dark:border-purple-500/40 relative">
              <div 
                className="bg-gradient-to-r from-purple-500 to-fuchsia-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${trainees.length > 0 ? Math.min(100, Math.round((todayAttendanceCount / trainees.length) * 100)) : 0}%` }}
              />
            </div>
          </button>

          {/* Card 3: Active Courses */}
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="w-full text-right bg-gradient-to-br from-indigo-50/95 via-white to-blue-50/90 dark:from-indigo-950/80 dark:via-slate-900/95 dark:to-blue-950/60 p-2.5 sm:p-3 rounded-2xl border border-indigo-300/90 dark:border-indigo-500/55 hover:border-indigo-500 dark:hover:border-indigo-400 flex flex-col justify-between h-[68px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(99,102,241,0.22),0_10px_22px_-8px_rgba(99,102,241,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(99,102,241,0.28),0_14px_26px_-8px_rgba(99,102,241,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(99,102,241,0.22),0_10px_24px_-10px_rgba(99,102,241,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(99,102,241,0.3),0_14px_28px_-8px_rgba(99,102,241,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-indigo-300/30 dark:bg-indigo-500/20 blur-xl group-hover:bg-indigo-300/45 dark:group-hover:bg-indigo-400/30 transition-colors" />
            <div className="flex items-center justify-between relative">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 bg-indigo-100/90 dark:bg-indigo-500/25 rounded-lg text-indigo-700 dark:text-indigo-300 border border-indigo-300/90 dark:border-indigo-500/45 shrink-0 shadow-2xs">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">دورات تدريبية فعالة</span>
              </div>
              <span className="text-base sm:text-lg font-black text-indigo-700 dark:text-indigo-300 font-mono tabular-nums">
                {courses.length}
              </span>
            </div>
            <div className="w-full h-4 mt-1 flex items-center overflow-hidden relative">
              <svg className="w-full h-full text-indigo-600 dark:text-indigo-400 opacity-80" viewBox="0 0 100 25" fill="none">
                <path d="M0 18 Q 20 8, 40 20 T 70 5 T 100 15" stroke="currentColor" strokeWidth="2" fill="none" />
                <circle cx="40" cy="20" r="2" fill="#6366f1" />
                <circle cx="70" cy="5" r="2" fill="#6366f1" />
              </svg>
            </div>
          </button>

          {/* Card 4: Trainer Rating */}
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="w-full text-right bg-gradient-to-br from-pink-50/95 via-white to-rose-50/90 dark:from-pink-950/80 dark:via-slate-900/95 dark:to-rose-950/60 p-2.5 sm:p-3 rounded-2xl border border-pink-300/90 dark:border-pink-500/55 hover:border-pink-500 dark:hover:border-pink-400 flex flex-col justify-between h-[68px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(236,72,153,0.22),0_10px_22px_-8px_rgba(236,72,153,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(236,72,153,0.28),0_14px_26px_-8px_rgba(236,72,153,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(236,72,153,0.22),0_10px_24px_-10px_rgba(236,72,153,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(236,72,153,0.3),0_14px_28px_-8px_rgba(236,72,153,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-pink-300/30 dark:bg-pink-500/20 blur-xl group-hover:bg-pink-300/45 dark:group-hover:bg-pink-400/30 transition-colors" />
            <div className="flex items-center justify-between relative">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 bg-pink-100/90 dark:bg-pink-500/25 rounded-lg text-pink-700 dark:text-pink-300 border border-pink-300/90 dark:border-pink-500/45 shrink-0 shadow-2xs">
                  <Flame className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">تقييم المدربين</span>
              </div>
              <span className="text-base sm:text-lg font-black text-pink-700 dark:text-pink-300 font-mono tabular-nums">
                4.9
              </span>
            </div>
            <div className="w-full h-4 mt-1 flex items-center overflow-hidden relative">
              <svg className="w-full h-full text-pink-600 dark:text-pink-400 opacity-80" viewBox="0 0 100 25" fill="none">
                <path d="M0 10 Q 25 22, 50 12 T 75 18 T 100 8" stroke="currentColor" strokeWidth="2" fill="none" />
                <circle cx="50" cy="12" r="2" fill="#ec4899" />
                <circle cx="75" cy="18" r="2" fill="#ec4899" />
              </svg>
            </div>
          </button>

          {/* Card 5: Exams & Assessments */}
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="col-span-2 lg:col-span-1 w-full text-right bg-gradient-to-br from-amber-50/95 via-white to-orange-50/90 dark:from-amber-950/80 dark:via-slate-900/95 dark:to-orange-950/60 p-2.5 sm:p-3 rounded-2xl border border-amber-300/90 dark:border-amber-500/55 hover:border-amber-500 dark:hover:border-amber-400 flex items-center justify-between h-[64px] sm:h-[74px] lg:h-[78px] relative overflow-hidden group transition-all duration-200 shadow-[0_3px_0_0_rgba(245,158,11,0.22),0_10px_22px_-8px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_rgba(245,158,11,0.28),0_14px_26px_-8px_rgba(245,158,11,0.42),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_3px_0_0_rgba(245,158,11,0.22),0_10px_24px_-10px_rgba(245,158,11,0.45)] dark:hover:shadow-[0_4px_0_0_rgba(245,158,11,0.3),0_14px_28px_-8px_rgba(245,158,11,0.55)] backdrop-blur-md cursor-pointer"
          >
            <div className="pointer-events-none absolute -top-6 -left-6 w-20 h-20 rounded-full bg-amber-300/30 dark:bg-amber-500/20 blur-xl group-hover:bg-amber-300/45 dark:group-hover:bg-amber-400/30 transition-colors" />
            <div className="relative">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">الاختبارات والتقييمات</div>
              <div className="text-sm font-black text-amber-700 dark:text-amber-300 font-mono tabular-nums mt-0.5">14 اختبار نشط</div>
            </div>
            <div className="p-2 bg-amber-100/90 dark:bg-amber-500/25 rounded-xl text-amber-700 dark:text-amber-300 border border-amber-300/90 dark:border-amber-500/45 relative shadow-2xs">
              <Award className="w-4 h-4" />
            </div>
          </button>

        </div>

      </div>

      {/* 2. BOTTOM SYSTEM BAR (DISCIPLINE BAR & EXPORT) */}
      <div className="bg-gradient-to-r from-white/95 via-purple-50/40 to-amber-50/40 dark:bg-gradient-to-r dark:from-[#0f172a] dark:via-[#0b101d] dark:to-[#0f172a] p-1.5 sm:p-2 rounded-2xl border border-purple-200/90 dark:border-slate-800 shadow-[0_3px_0_0_rgba(147,51,234,0.12),0_10px_24px_-10px_rgba(147,51,234,0.2)] dark:shadow-md flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0 mt-1.5">
        
        {/* Export & Backup Pill Button */}
        <button 
          type="button"
          onClick={() => showToast('جاري تصدير نسخة احتياطية واسعة من النظام...', 'info')}
          className="flex items-center gap-1.5 sm:gap-2 bg-gradient-to-b from-emerald-50 to-emerald-100/80 dark:bg-none dark:bg-emerald-600/25 border border-emerald-300 dark:border-emerald-500/60 hover:from-emerald-100 hover:to-emerald-200/70 text-emerald-800 dark:text-emerald-300 px-3 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all shrink-0 active:scale-95 cursor-pointer shadow-[0_2px_0_0_rgba(16,185,129,0.22)] dark:shadow-sm"
        >
          <Download className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
          <span>تصدير واسع للاحتياطي</span>
        </button>

        {/* General Discipline Progress Bar */}
        <div className="flex-1 min-w-[160px] sm:min-w-[200px] flex flex-col gap-1 px-1 sm:px-2">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold gap-1">
             <span className="text-cyan-700 dark:text-cyan-400 font-mono tabular-nums">الانضباط العام: 98.2%</span>
             <span className="text-amber-700 dark:text-amber-400 hidden sm:inline font-mono tabular-nums">المقر الرئيسي: 65%</span>
             <span className="text-purple-700 dark:text-blue-400 hidden sm:inline font-mono tabular-nums">فرع بدر: 35%</span>
          </div>
          <div className="h-2 bg-slate-100 dark:bg-slate-950 rounded-full w-full flex overflow-hidden border border-slate-200 dark:border-slate-800 shadow-inner">
             <div className="bg-purple-600 dark:bg-blue-500 h-full w-[35%]" />
             <div className="bg-amber-500 dark:bg-amber-400 h-full w-[65%]" />
          </div>
        </div>

        {/* Active Flow Indicator */}
        <div className="flex items-center gap-2 text-purple-900 dark:text-white font-bold text-xs shrink-0 bg-gradient-to-b from-purple-50 to-purple-100/80 dark:bg-none dark:bg-[#070b14] px-3 py-1.5 rounded-xl border border-purple-200 dark:border-amber-500/40 shadow-[0_2px_0_0_rgba(147,51,234,0.16)] dark:shadow-sm">
          <Activity className="w-4 h-4 text-purple-600 dark:text-amber-400 animate-pulse" />
          <span>التدفق النشط</span>
        </div>
      </div>

      {/* 4. MODAL: HONOR ROLL OF OUTSTANDING TRAINEES (لوحة شرف للمتميزين) */}
      {showHonorModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0d1424] border-2 border-amber-300 dark:border-amber-500/60 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative text-right">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-6 border-b border-amber-200 dark:border-amber-500/30 pb-4">
              <button 
                type="button"
                onClick={() => setShowHonorModal(false)}
                className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="text-xl font-black text-amber-700 dark:text-amber-400 flex items-center gap-2 justify-end">
                    <span>🏆 لوحة شرف المتدربين المتميزين (نجوم الأسبوع)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">أوائل الكورسات والمجموعات الحاصلين على أعلى معدلات الأداء والالتزام</p>
                </div>
                <div className="p-3 bg-amber-100 dark:bg-amber-500/20 rounded-2xl text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-500/40">
                  <Trophy className="w-8 h-8 animate-pulse" />
                </div>
              </div>
            </div>

            {/* Top 3 Medals Stage or Empty State */}
            {honorTrainees.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/60 rounded-3xl border border-purple-200 dark:border-purple-500/20 mb-6">
                <Crown className="w-12 h-12 text-amber-500 mx-auto mb-3 animate-bounce" />
                <h4 className="text-base font-black text-slate-900 dark:text-white mb-1">لوحة الشرف جاهزة لاستقبال المتفوقين</h4>
                <p className="text-xs text-slate-500 dark:text-slate-300 max-w-md mx-auto">
                  يتم تصنيف وترتيب المتدربين الأوائل تلقائياً بناءً على رصيد النجوم والنقاط ونسبة الحضور بمجرد تسجيل المتدربين في النظام.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {honorTrainees.slice(0, 3).map((item, idx) => (
                  <div 
                    key={item.id} 
                    className={`p-4 rounded-2xl border flex flex-col items-center text-center relative overflow-hidden shadow-sm transition-all hover:scale-105 ${
                      idx === 0 ? 'bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/40 dark:to-slate-900 border-amber-400 ring-2 ring-amber-500/30' :
                      idx === 1 ? 'bg-gradient-to-b from-purple-50 to-white dark:from-purple-950/40 dark:to-slate-900 border-purple-400 ring-2 ring-purple-500/20' :
                      'bg-slate-50 dark:bg-gradient-to-b dark:from-slate-900 dark:to-slate-950 border-slate-200 dark:border-amber-600/60'
                    }`}
                  >
                    <div className="absolute top-2 right-2">
                      {idx === 0 && <span className="text-2xl" title="المركز الأول">🥇</span>}
                      {idx === 1 && <span className="text-2xl" title="المركز الثاني">🥈</span>}
                      {idx === 2 && <span className="text-2xl" title="المركز الثالث">🥉</span>}
                    </div>

                    {item.avatar ? (
                      <img 
                        src={item.avatar} 
                        alt={item.name} 
                        className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 mb-2 shadow-sm"
                      />
                    ) : (
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black mb-2 shadow-sm border-2 ${
                        idx === 0 ? 'bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 border-amber-300' :
                        idx === 1 ? 'bg-gradient-to-tr from-purple-600 to-indigo-500 text-white border-purple-300' :
                        'bg-gradient-to-tr from-rose-600 to-pink-500 text-white border-rose-300'
                      }`}>
                        {item.initial}
                      </div>
                    )}
                    
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-0.5">{item.name}</h4>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-bold mb-1">{item.course}</p>
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-500/30 mb-2">
                      {item.badge}
                    </span>
                    
                    <div className="bg-slate-100 dark:bg-[#070b14]/80 px-3 py-1 rounded-full border border-slate-200 dark:border-amber-500/30 text-xs font-mono font-black text-emerald-700 dark:text-emerald-400">
                      {item?.grade || 'متميز'}
                    </div>

                    <button
                      type="button"
                      onClick={() => openHonorCertificate(item, idx)}
                      className={`mt-2.5 w-full py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 ${
                        idx === 0
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-105 text-slate-950 shadow-md shadow-amber-500/20'
                          : 'bg-purple-100 dark:bg-purple-950/60 hover:bg-purple-200 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-700/50'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>{idx === 0 ? 'شهادة المركز الأول 📜' : 'منح شهادة تقدير 📜'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Trainees List Table */}
            {honorTrainees.length > 0 && (
              <div className="bg-slate-50 dark:bg-[#070b14]/80 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="p-3 bg-purple-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-400 flex justify-between">
                  <span>المتدرب والدورة التدريبية</span>
                  <span>التقدير والنقاط</span>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800/60 max-h-60 overflow-y-auto">
                  {honorTrainees.map((t, idx) => (
                    <div key={t.id} className="p-3 flex items-center justify-between hover:bg-purple-50/50 dark:hover:bg-slate-900/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-center text-xs font-mono font-bold text-purple-700 dark:text-amber-400">#{idx + 1}</span>
                        <div>
                          <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>{t.name}</span>
                            <span className="text-[9px] text-purple-800 dark:text-amber-400 bg-purple-100 dark:bg-amber-500/15 px-1.5 py-0.2 rounded font-normal">
                              {t.badge}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">{t.course} {t.group ? `• ${t.group}` : ''}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-mono">{t?.grade || 'متميز'}</span>
                        <span className="text-[11px] font-mono text-purple-800 dark:text-amber-400 bg-purple-100 dark:bg-amber-500/10 px-2 py-0.5 rounded-full border border-purple-200 dark:border-amber-500/20">
                          {t.points} نقطة
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHonorModal(false)}
                className="bg-purple-700 hover:bg-purple-600 text-white px-5 py-2 rounded-xl text-xs font-black transition-all shadow-md cursor-pointer"
              >
                إغلاق النافذة
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 6. TRAINEE PROFILE CARD MODAL (CLEAN & SIMPLE) */}
      {selectedTrainee && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="relative max-w-md w-full">

            {/* Main Compact Trainee Card */}
            <div className="bg-white dark:bg-slate-900 border-2 border-amber-400 rounded-3xl w-full p-6 shadow-2xl relative text-right z-10">

              <button 
                type="button"
                onClick={() => setSelectedTrainee(null)}
                className="absolute top-4 left-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors cursor-pointer z-20"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center text-center mb-6 pt-3">
                <div className="relative mb-3">
                  <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-amber-400 via-purple-500 to-cyan-400 blur-md opacity-40 dark:opacity-70 animate-spin duration-1000"></div>
                  {selectedTrainee.avatar ? (
                    <img 
                      src={selectedTrainee.avatar} 
                      alt={selectedTrainee.name} 
                      className="relative w-24 h-24 rounded-full object-cover border-4 border-amber-400 shadow-xl"
                    />
                  ) : (
                    <div className="relative w-24 h-24 rounded-full bg-gradient-to-tr from-amber-400 to-amber-600 text-white border-4 border-amber-300 flex flex-col items-center justify-center font-black shadow-xl">
                      <span className="text-2xl mb-0.5">{selectedTrainee.gender === 'female' ? '👩‍🎓' : '👨‍🎓'}</span>
                      <span className="text-xs text-white font-bold">{selectedTrainee.initial}</span>
                    </div>
                  )}
                </div>

                <h3 className="text-2xl font-black text-slate-900 dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-r dark:from-amber-300 dark:via-yellow-200 dark:to-amber-400 mb-1 flex items-center gap-2 justify-center drop-shadow-xs">
                  <span>👑</span>
                  <span>{selectedTrainee.name}</span>
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-300/90 font-bold mb-2">{selectedTrainee.course} {selectedTrainee.group ? `• ${selectedTrainee.group}` : ''}</p>
                <span className="text-xs bg-amber-50 dark:bg-gradient-to-r dark:from-amber-500/20 dark:to-purple-500/20 text-amber-800 dark:text-amber-300 font-black px-4 py-1.5 rounded-full border border-amber-300 dark:border-amber-400/60 shadow-xs">
                  {selectedTrainee.badge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-slate-50 dark:bg-slate-950/80 p-3.5 rounded-2xl border border-slate-200 dark:border-amber-500/30 text-center shadow-xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">رصيد النقاط والنجوم</span>
                  <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono">⭐ {selectedTrainee.points} نقطة</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950/80 p-3.5 rounded-2xl border border-slate-200 dark:border-emerald-500/30 text-center shadow-xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">مستوى الأداء والتقدير</span>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono">{selectedTrainee?.grade || 'ممتاز'}</span>
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setSelectedTrainee(null)}
                  className="w-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black py-3 rounded-2xl text-xs transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                >
                  إغلاق بطاقة المتدرب المتميز
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Celebration Overlay with Fireworks, Balloons, and Fanfare */}
      {showCelebration && (
        <Suspense fallback={null}>
          <SessionCelebrationOverlay
            isOpen={showCelebration}
            onClose={() => setShowCelebration(false)}
            sessionTitle="لوحة شرف نجوم الأسبوع المتألقين"
            starWinnerName={selectedTrainee?.name}
            starWinnerPoints={selectedTrainee?.points}
          />
        </Suspense>
      )}

      {/* Pre-filled Auto-Linked Honor Roll Certificate Modal */}
      {isHonorCertOpen && (
        <Suspense fallback={null}>
          <LectureExcellenceCertificateModal
            isOpen={isHonorCertOpen}
            onClose={() => {
              setIsHonorCertOpen(false);
              setHonorCertInitialData(undefined);
            }}
            initialData={honorCertInitialData}
          />
        </Suspense>
      )}

    </div>
  );
};
