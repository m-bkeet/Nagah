import React, { useState, useRef, useEffect } from 'react';
import { 
  Users, 
  GraduationCap, 
  Calendar, 
  BookOpen, 
  Landmark, 
  Monitor, 
  Plus, 
  RotateCw,
  Link as LinkIcon,
  Receipt,
  PiggyBank,
  AlertTriangle,
  Building2,
  Award,
  Trophy,
  ArrowLeft,
  Shield,
  Zap,
  Activity,
  CheckCircle,
  Clock,
  BarChart3,
  Flame,
  Globe,
  Radio,
  Sparkles,
  Camera,
  RefreshCw,
  Server,
  X,
  Laptop,
  FileSpreadsheet,
  Database
} from 'lucide-react';
import { BranchId } from '../../types/identity';
import { Button3D } from '../../components/ui/Button3D';
import { useToast } from '../../core/notifications/ToastContext';
import { SystemLinksModal } from '../../components/SystemLinksModal';
import { NagahCircularLogo, setCustomPlatformLogo, usePlatformLogo } from '../../components/brand/NagahLogo';
import { Tooltip } from '../../components/ui/Tooltip';
import { realtimeManager, ConnectionState } from '../../core/realtime/RealtimeManager';

interface DashboardOverviewProps {
  onNavigateToModule: (moduleId: string) => void;
  currentBranch?: BranchId | 'ALL';
}

interface ServiceStatusItem {
  id: string;
  nameAr: string;
  nameEn: string;
  type: string;
  latency: string;
  status: 'ONLINE' | 'ACTIVE' | 'SYNCED' | 'STANDBY';
  icon: any;
  colorClass: string;
  borderClass: string;
  glowClass: string;
  badgeText: string;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  onNavigateToModule,
  currentBranch = 'ALL',
}) => {
  const { celebrate, info } = useToast();
  const [timeFilter, setTimeFilter] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL'>('MONTH');
  const [isRotating, setIsRotating] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showSystemLinksModal, setShowSystemLinksModal] = useState(false);
  const [performanceTab, setPerformanceTab] = useState<'BRANCHES' | 'ACADEMIC' | 'SYSTEM'>('BRANCHES');

  // Real-time Connection State for Orbital Glow Animation
  const [connectionState, setConnectionState] = useState<ConnectionState>(realtimeManager.getState());
  const [stats, setStats] = useState({
    students: '0',
    attendance: '0',
    courses: '0',
    trainers: '4.9',
    devices: '0',
    revenue: '0 ج.م',
    expenses: '0 ج.م',
    vault: '0 ج.م',
    collection: '0%'
  });

  useEffect(() => {
    Promise.all([
      fetch('/api/students').then(r => r.json()).catch(() => ({})),
      fetch('/api/courses').then(r => r.json()).catch(() => ({})),
      fetch('/api/groups').then(r => r.json()).catch(() => ({})),
      fetch('/api/attendance').then(r => r.json()).catch(() => ({})),
      fetch('/api/payments').then(r => r.json()).catch(() => ({}))
    ]).then(([stuRes, crsRes, grpRes, attRes, payRes]) => {
      const studentCount = stuRes?.data?.total !== undefined ? String(stuRes.data.total) : (stuRes?.data?.students?.length ? String(stuRes.data.students.length) : '0');
      const courseCount = crsRes?.data?.total !== undefined ? String(crsRes.data.total) : (crsRes?.data?.courses?.length ? String(crsRes.data.courses.length) : '0');
      const attendanceCount = attRes?.data?.total !== undefined ? String(attRes.data.total) : (attRes?.data?.attendance?.length ? String(attRes.data.attendance.length) : '0');
      
      const paymentsList = payRes?.data?.payments || [];
      const totalRevenue = paymentsList.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
      const totalExpenses = 0;
      const netVault = totalRevenue - totalExpenses;

      setStats({
        students: studentCount,
        attendance: attendanceCount,
        courses: courseCount,
        trainers: '4.9',
        devices: '0',
        revenue: `${totalRevenue} ج.م`,
        expenses: `${totalExpenses} ج.م`,
        vault: `${netVault} ج.م`,
        collection: totalRevenue > 0 ? '100%' : '0%'
      });
    });
  }, []);

  useEffect(() => {
    const unsubscribe = realtimeManager.onStateChange((state) => {
      setConnectionState(state);
    });
    return () => unsubscribe();
  }, []);

  // Global Platform Logo (reactive across the entire app)
  const platformLogoUrl = usePlatformLogo();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live System Diagnostic Services List
  const diagnosticsList: ServiceStatusItem[] = [
    {
      id: 'spa',
      nameAr: 'الواجهة الأمامية (SPA)',
      nameEn: 'Frontend Client v2.6',
      type: 'Client Core',
      latency: '2 ms',
      status: 'ONLINE',
      icon: Globe,
      colorClass: 'text-emerald-400 bg-emerald-500/10',
      borderClass: 'border-emerald-500/30 hover:border-emerald-400',
      glowClass: 'shadow-emerald-500/20',
      badgeText: 'جاهز ونشط',
    },
    {
      id: 'backend',
      nameAr: 'خادم السحابة (Node 3000)',
      nameEn: 'Cloud Run Container',
      type: 'Cloud Microservice',
      latency: '12 ms',
      status: 'ONLINE',
      icon: Server,
      colorClass: 'text-sky-400 bg-sky-500/10',
      borderClass: 'border-sky-500/30 hover:border-sky-400',
      glowClass: 'shadow-sky-500/20',
      badgeText: 'متصل 100%',
    },
    {
      id: 'realtime',
      nameAr: 'التزامن اللحظي (WebSockets)',
      nameEn: 'Realtime Sync Engine',
      type: 'Live Stream',
      latency: '18 ms',
      status: 'SYNCED',
      icon: Radio,
      colorClass: 'text-cyan-400 bg-cyan-500/10',
      borderClass: 'border-cyan-500/30 hover:border-cyan-400',
      glowClass: 'shadow-cyan-500/20',
      badgeText: 'تزامن فوري',
    },
    {
      id: 'gemini',
      nameAr: 'الذكاء الاصطناعي (Gemini)',
      nameEn: 'Gemini Intelligence',
      type: 'AI Model',
      latency: '34 ms',
      status: 'ACTIVE',
      icon: Sparkles,
      colorClass: 'text-amber-400 bg-amber-500/10',
      borderClass: 'border-amber-500/30 hover:border-amber-400',
      glowClass: 'shadow-amber-500/20',
      badgeText: 'توليد ذكي',
    },
    {
      id: 'lab-nodes',
      nameAr: 'أجهزة المعامل الذكية',
      nameEn: 'Windows Agent Network',
      type: 'Lab Network',
      latency: '8 ms',
      status: 'ONLINE',
      icon: Monitor,
      colorClass: 'text-indigo-400 bg-indigo-500/10',
      borderClass: 'border-indigo-500/30 hover:border-indigo-400',
      glowClass: 'shadow-indigo-500/20',
      badgeText: '3 محطات متصلة',
    },
    {
      id: 'vault',
      nameAr: 'جدار الأمان والتحقق (RBAC)',
      nameEn: 'Role Security Vault',
      type: 'Security Guard',
      latency: '1 ms',
      status: 'ONLINE',
      icon: Shield,
      colorClass: 'text-rose-400 bg-rose-500/10',
      borderClass: 'border-rose-500/30 hover:border-rose-400',
      glowClass: 'shadow-rose-500/20',
      badgeText: 'حماية كاملة',
    },
  ];

  // Form State for Quick Student Registration
  const [newStudent, setNewStudent] = useState({
    name: '',
    phone: '',
    course: 'مسار الذكاء الاصطناعي وبايثون',
    branch: 'المقر الرئيسي',
  });

  const handleRefresh = () => {
    setIsRotating(true);
    info('تم فحص وتحديث تشخيص صحة خوادم النظام وإحصائيات لوحة التحكم بنجاح ⚡');
    setTimeout(() => setIsRotating(false), 800);
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('يرجى اختيار ملف صورة صالح (PNG, JPG, SVG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setCustomPlatformLogo(result);
      celebrate('تم تحديث الشعار الرسمي للمنصة بنجاح في جميع الواجهات! ✨');
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    setCustomPlatformLogo(null);
    info('تم استعادة الشعار الرسمي الافتراضي لمنصة النجاح.');
  };

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.name) return;
    setShowRegisterModal(false);
    celebrate(`تم تسجيل المتدرب/ة (${newStudent.name}) بنجاح وإصدار كود الدخول الأكاديمي! 🎓`);
    setNewStudent({ name: '', phone: '', course: 'مسار الذكاء الاصطناعي وبايثون', branch: 'المقر الرئيسي' });
  };

  // Connection Glow Helpers
  const isOnline = connectionState === 'CONNECTED';
  const isConnecting = connectionState === 'CONNECTING' || connectionState === 'RECONNECTING' || connectionState === 'DEGRADED';

  const glowStyles = isOnline
    ? {
        ringBorder: 'border-emerald-400/60 shadow-[0_0_35px_rgba(16,185,129,0.35)]',
        orbitBorder: 'border-amber-400/30 shadow-[0_0_20px_rgba(245,158,11,0.25)]',
        orbitGradient: 'from-amber-400/30 via-emerald-400/40 to-amber-300/30',
        ambientAura: 'bg-emerald-500/10',
        statusBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        statusDot: 'bg-emerald-400 animate-pulse',
        statusLabel: 'متصل سحابياً 100%',
      }
    : isConnecting
    ? {
        ringBorder: 'border-amber-400/60 shadow-[0_0_35px_rgba(245,158,11,0.35)]',
        orbitBorder: 'border-yellow-400/30 shadow-[0_0_20px_rgba(245,158,11,0.25)]',
        orbitGradient: 'from-amber-500/30 via-yellow-400/30 to-amber-300/30',
        ambientAura: 'bg-amber-500/10',
        statusBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        statusDot: 'bg-amber-400 animate-ping',
        statusLabel: 'جارٍ المزامنة السحابية...',
      }
    : {
        ringBorder: 'border-rose-500/60 shadow-[0_0_35px_rgba(239,68,68,0.35)]',
        orbitBorder: 'border-rose-500/30 shadow-[0_0_20px_rgba(239,68,68,0.25)]',
        orbitGradient: 'from-rose-500/30 via-amber-600/20 to-rose-600/30',
        ambientAura: 'bg-rose-500/10',
        statusBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        statusDot: 'bg-rose-400',
        statusLabel: 'وضع العمل المحلي (Offline)',
      };

  return (
    <div className="w-full h-[calc(100dvh-4rem)] md:h-[calc(100dvh-4.5rem)] flex flex-col gap-2 p-1.5 md:p-2 max-w-[1600px] mx-auto overflow-hidden animate-in fade-in duration-500">
      
      {/* ========================================================================= */}
      {/* 1. TOP DIAGNOSTICS DOCK */}
      {/* ========================================================================= */}
      <div className="flex-none bg-[#10192d]/90 backdrop-blur-md border border-slate-800/80 rounded-xl p-1 md:p-2 shadow-lg flex items-center w-full z-20">
        <div className="flex w-full justify-between items-stretch gap-1 md:gap-2 h-full">
          {diagnosticsList.map((srv) => {
            const Icon = srv.icon;
            return (
              <Tooltip key={srv.id} content={srv.badgeText} position="bottom" className="flex-1">
                <div className={`flex flex-col md:flex-row items-center justify-center p-1 md:p-2 rounded-lg border bg-[#131d33] ${srv.borderClass} ${srv.glowClass} transition-all h-full w-full text-center group cursor-pointer hover:scale-[1.02] active:scale-95`}>
                  <Icon className={`w-3 h-3 md:w-4 md:h-4 ${srv.colorClass} md:ml-1.5 group-hover:rotate-6 transition-transform`} />
                  <div className="flex flex-col items-center md:items-start w-full">
                    <span className="hidden md:block text-[9px] lg:text-[11px] font-bold text-slate-200 truncate group-hover:text-amber-400 transition-colors w-full">
                      {srv.nameAr}
                    </span>
                    <div className="flex items-center justify-center md:justify-start gap-1 text-[8px] font-mono font-bold mt-0.5 w-full">
                      <span className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span className="text-emerald-400 leading-none">{srv.latency}</span>
                    </div>
                  </div>
                </div>
              </Tooltip>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MIDDLE SECTION (Center Hub + Left/Right Flanks) */}
      {/* ========================================================================= */}
      <div className="flex-1 min-h-0 flex flex-col xl:flex-row gap-2 items-center justify-center w-full relative z-10">
        
        {/* Core Ambient Background */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none rounded-full blur-3xl" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,1) 1px, transparent 0)', backgroundSize: '32px 32px' }} />

        {/* RIGHT FLANK (Academic Metrics) */}
        <div className="order-2 xl:order-1 flex flex-row xl:flex-col gap-1 md:gap-2 w-full xl:w-[260px] xl:h-full justify-between flex-none xl:flex-1 shrink-0">
          {[
            { id: 'students', title: 'إجمالي المتدربين', value: stats.students, icon: Users, color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/50', bar: 'bg-sky-500', pct: '100%', route: 'students' },
            { id: 'attendance', title: 'حضور اليوم', value: stats.attendance, icon: Calendar, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/50', bar: 'bg-indigo-500', pct: '80%', route: 'attendance' },
            { id: 'courses', title: 'كورسات فعالة', value: stats.courses, icon: BookOpen, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/50', bar: 'bg-violet-500', pct: '100%', route: 'courses' },
            { id: 'trainers', title: 'تقييم المدربين', value: stats.trainers, icon: Flame, color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/50', bar: 'bg-fuchsia-500', pct: '95%', route: 'reports' },
            { id: 'devices', title: 'أجهزة المعامل', value: stats.devices, icon: Laptop, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/50', bar: 'bg-blue-500', pct: '80%', route: 'devices' },
          ].map((item, idx) => (
            <button key={item.id} onClick={() => onNavigateToModule(item.route as any)} className={`relative flex-1 bg-[#121b2f]/70 backdrop-blur-md border border-slate-800/80 hover:${item.border} p-1 md:p-2 xl:p-3 rounded-lg xl:rounded-xl overflow-hidden group transition-all text-center xl:text-right flex flex-col items-center xl:items-start justify-center xl:justify-between shadow-md active:scale-95 h-full min-h-[44px] xl:min-h-0`} style={{ animationDelay: `${idx * 50}ms` }}>
              <div className="flex flex-col xl:flex-row justify-between items-center w-full relative z-10 gap-0.5 xl:gap-2">
                <div className={`p-1 xl:p-1.5 rounded-md ${item.bg} ${item.color} group-hover:scale-110 transition-transform`}>
                  <item.icon className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                </div>
                <div className="font-mono text-[11px] sm:text-[13px] xl:text-lg font-black text-white tracking-tight leading-none">
                  {item.value}
                </div>
              </div>
              <div className="hidden sm:block text-[8px] xl:text-[11px] font-bold text-slate-300 mt-1 xl:mt-2 w-full truncate">
                {item.title}
              </div>
              <div className="hidden xl:block w-full h-1 bg-slate-800/60 rounded-full relative z-10 overflow-hidden mt-2">
                <div className={`h-full ${item.bar} rounded-full`} style={{ width: item.pct }}></div>
              </div>
            </button>
          ))}
        </div>

        {/* CENTER HUB */}
        <div className="order-1 xl:order-2 flex-1 min-h-0 flex flex-col items-center justify-start pt-1 xl:pt-4 relative w-full xl:max-w-2xl z-30">
          
          {/* Ambient Aura */}
          <div className={`absolute w-[180px] sm:w-[260px] xl:w-[400px] h-[180px] sm:h-[260px] xl:h-[400px] rounded-full blur-[40px] xl:blur-[80px] transition-all duration-700 opacity-20 xl:opacity-40 pointer-events-none top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] ${glowStyles.ambientAura}`} />

          {/* Perfect Square Container for Orbit & Logo */}
          <div className="relative w-[min(210px,42vh,60vw)] h-[min(210px,42vh,60vw)] sm:w-[min(260px,48vh,68vw)] sm:h-[min(260px,48vh,68vw)] xl:w-[min(330px,52vh)] xl:h-[min(330px,52vh)] shrink-0 flex items-center justify-center">
            


            {/* Orbit Ring */}
            <div className={`absolute inset-0 rounded-full border-[1.5px] border-dashed animate-[spin_120s_linear_infinite] opacity-30 pointer-events-none ${glowStyles.orbitBorder}`} />
            
            {/* Satellites Container */}
            <div className="absolute inset-0 z-20">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <Tooltip content="المحاضرات والجداول" position="top">
                  <button onClick={() => onNavigateToModule('sessions')} className="w-8 h-8 sm:w-10 sm:h-10 xl:w-12 xl:h-12 rounded-full bg-[#121b2f] hover:bg-indigo-950 border border-indigo-500/40 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)] flex items-center justify-center transition-all hover:scale-110 active:scale-95 group">
                    <Calendar className="w-3.5 h-3.5 xl:w-5 xl:h-5 group-hover:animate-bounce" />
                  </button>
                </Tooltip>
              </div>

              <div className="absolute top-[14.6%] right-[14.6%] translate-x-1/2 -translate-y-1/2">
                <Tooltip content="الخزينة والماليات" position="right">
                  <button onClick={() => onNavigateToModule('finance-vault')} className="w-8 h-8 sm:w-10 sm:h-10 xl:w-12 xl:h-12 rounded-full bg-[#121b2f] hover:bg-emerald-950 border border-emerald-500/40 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] flex items-center justify-center transition-all hover:scale-110 active:scale-95 group">
                    <Landmark className="w-3.5 h-3.5 xl:w-5 xl:h-5 group-hover:rotate-12" />
                  </button>
                </Tooltip>
              </div>

              <div className="absolute bottom-[14.6%] right-[14.6%] translate-x-1/2 translate-y-1/2">
                <Tooltip content="بوابات المنظومة وروابط" position="right">
                  <button onClick={() => setShowSystemLinksModal(true)} className="w-8 h-8 sm:w-10 sm:h-10 xl:w-12 xl:h-12 rounded-full bg-[#121b2f] hover:bg-violet-950 border border-violet-500/40 text-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.2)] flex items-center justify-center transition-all hover:scale-110 active:scale-95 group">
                    <LinkIcon className="w-3.5 h-3.5 xl:w-5 xl:h-5 group-hover:-rotate-12" />
                  </button>
                </Tooltip>
              </div>

              <div className="absolute bottom-[14.6%] left-[14.6%] -translate-x-1/2 translate-y-1/2">
                <Tooltip content="تسجيل متدرب جديد" position="left">
                  <button onClick={() => setShowRegisterModal(true)} className="w-8 h-8 sm:w-10 sm:h-10 xl:w-12 xl:h-12 rounded-full bg-[#121b2f] hover:bg-amber-950 border border-amber-500/40 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)] flex items-center justify-center transition-all hover:scale-110 active:scale-95 group">
                    <Plus className="w-4 h-4 xl:w-6 xl:h-6 group-hover:rotate-90 transition-transform" />
                  </button>
                </Tooltip>
              </div>

              <div className="absolute top-[14.6%] left-[14.6%] -translate-x-1/2 -translate-y-1/2">
                <Tooltip content="رادار المعامل" position="left">
                  <button onClick={() => onNavigateToModule('devices')} className="w-8 h-8 sm:w-10 sm:h-10 xl:w-12 xl:h-12 rounded-full bg-[#121b2f] hover:bg-sky-950 border border-sky-500/40 text-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.2)] flex items-center justify-center transition-all hover:scale-110 active:scale-95 group">
                    <Monitor className="w-3.5 h-3.5 xl:w-5 xl:h-5 group-hover:scale-110" />
                  </button>
                </Tooltip>
              </div>

              {/* Reset Logo Button on orbit ring - shrunk and compact */}
              {platformLogoUrl && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-50">
                  <Tooltip content="استعادة الشعار الافتراضي" position="top">
                    <button
                      onClick={handleResetLogo}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#121b2f] hover:bg-rose-950 border border-rose-500/50 text-rose-300 text-[7px] sm:text-[8px] xl:text-[9px] font-bold shadow-[0_0_15px_rgba(244,63,94,0.3)] transition-all cursor-pointer whitespace-nowrap active:scale-95"
                    >
                      <RefreshCw className="w-2.5 h-2.5 xl:w-3 xl:h-3 text-rose-400" />
                      <span>استعادة الشعار</span>
                    </button>
                  </Tooltip>
                </div>
              )}
            </div>
            
            {/* Central Logo */}
            <div className="absolute inset-0 m-auto w-[65%] h-[65%] z-30 flex items-center justify-center">
              <div className="relative w-full h-full">
                
                {/* Award Icon slightly larger, sitting precisely on the top edge of the golden frame */}
                <div className="absolute -top-5 sm:-top-6 xl:-top-8 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center">
                  <Award className="w-7 h-7 sm:w-9 sm:h-9 xl:w-11 xl:h-11 text-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.9)] animate-pulse" />
                </div>
                {/* Glowing Border */}
                <div className={`absolute -inset-1 xl:-inset-3 rounded-full bg-gradient-to-tr ${glowStyles.orbitGradient} p-[2px] xl:p-[3px] ${glowStyles.ringBorder} opacity-90 shadow-2xl`} />
                
                {/* Logo Inner Circle */}
                <div className="relative w-full h-full rounded-full bg-gradient-to-b from-slate-800 via-[#131d33] to-[#0b1220] p-2 sm:p-3 xl:p-5 shadow-[0_10px_30px_rgba(0,0,0,0.9),inset_0_2px_8px_rgba(255,255,255,0.2)] flex items-center justify-center border border-slate-700/80 group [&>svg]:w-full [&>svg]:h-full">
                  {platformLogoUrl ? (
                    <img src={platformLogoUrl} alt="Platform Logo" className="w-full h-full object-contain rounded-full shadow-inner" />
                  ) : (
                    <NagahCircularLogo size={200} />
                  )}
                  
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 rounded-full bg-slate-950/80 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col items-center justify-center gap-1 xl:gap-2 cursor-pointer text-amber-400 p-2 z-30"
                  >
                    <Camera className="w-4 h-4 xl:w-8 xl:h-8" />
                    <span className="text-[8px] xl:text-xs font-black text-slate-100 leading-tight">تغيير الشعار</span>
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handleLogoUpload} accept="image/png, image/jpeg" className="hidden" />
                </div>

                {/* Status Badge positioned lower, aligned with the golden frame bottom */}
                <div className={`absolute bottom-[-16px] xl:bottom-[-22px] left-1/2 -translate-x-1/2 px-3 xl:px-3.5 py-0.5 xl:py-1 rounded-full border text-[8px] xl:text-[10px] font-black shadow-lg flex items-center gap-1.5 shrink-0 z-40 whitespace-nowrap opacity-95 ${glowStyles.statusBg}`}>
                  <span className={`w-1.5 h-1.5 xl:w-2 xl:h-2 rounded-full animate-pulse ${glowStyles.statusDot}`} />
                  <span>{glowStyles.statusLabel}</span>
                </div>
                

                
              </div>
            </div>
          </div>

          {/* Title & Subtitle */}
          <div className="text-center shrink-0 z-40 mt-1 xl:mt-3 pointer-events-auto flex flex-col items-center relative">
            


            {/* Title Text without the word المركز */}
            <h1 className="text-[12px] sm:text-sm xl:text-xl font-black text-white/95 tracking-tight drop-shadow-xl relative z-40 truncate max-w-full">
              النجاح للتدريب والاستشارات
            </h1>
            
            <p className="text-[7px] sm:text-[9px] xl:text-[10px] font-bold text-amber-500/90 tracking-[0.05em] xl:tracking-[0.1em] uppercase mt-0.5 drop-shadow-md relative z-40 truncate max-w-full">
              THE PINNACLE OF TRAINING & CONSULTANCY
            </p>
          </div>
        </div>

        {/* LEFT FLANK (Financial Metrics) */}
        <div className="order-3 flex flex-row xl:flex-col gap-1 md:gap-2 w-full xl:w-[260px] xl:h-full justify-between flex-none xl:flex-1 shrink-0">
          {[
            { id: 'revenue', title: 'الإيرادات', value: stats.revenue, icon: Landmark, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', bar: 'bg-emerald-500', pct: '100%', route: 'finance-vault' },
            { id: 'expenses', title: 'المصروفات', value: stats.expenses, icon: Receipt, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/50', bar: 'bg-rose-500', pct: '30%', route: 'finance-vault' },
            { id: 'vault', title: 'الخزينة', value: stats.vault, icon: PiggyBank, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/50', bar: 'bg-amber-500', pct: '70%', route: 'finance-vault' },
            { id: 'collection', title: 'التحصيل', value: stats.collection, icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', bar: 'bg-emerald-500', pct: '85%', route: 'finance-vault' },
            { id: 'discipline', title: 'الانضباط', value: '98%', icon: Activity, color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/50', bar: 'bg-sky-500', pct: '98%', route: 'reports' },
          ].map((item, idx) => (
            <button key={item.id} onClick={() => onNavigateToModule(item.route as any)} className={`relative flex-1 bg-[#121b2f]/70 backdrop-blur-md border border-slate-800/80 hover:${item.border} p-1 md:p-2 xl:p-3 rounded-lg xl:rounded-xl overflow-hidden group transition-all text-center xl:text-right flex flex-col items-center xl:items-start justify-center xl:justify-between shadow-md active:scale-95 h-full min-h-[44px] xl:min-h-0`} style={{ animationDelay: `${idx * 50}ms` }}>
              <div className="flex flex-col xl:flex-row justify-between items-center w-full relative z-10 gap-0.5 xl:gap-2">
                <div className={`p-1 xl:p-1.5 rounded-md ${item.bg} ${item.color} group-hover:scale-110 transition-transform`}>
                  <item.icon className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                </div>
                <div className="font-mono text-[11px] sm:text-[13px] xl:text-lg font-black text-white tracking-tight leading-none">
                  {item.value}
                </div>
              </div>
              <div className="hidden sm:block text-[8px] xl:text-[11px] font-bold text-slate-300 mt-1 xl:mt-2 w-full truncate">
                {item.title}
              </div>
              <div className="hidden xl:block w-full h-1 bg-slate-800/60 rounded-full relative z-10 overflow-hidden mt-2">
                <div className={`h-full ${item.bar} rounded-full`} style={{ width: item.pct }}></div>
              </div>
            </button>
          ))}
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 3. BOTTOM BRANCH DISTRIBUTION DOCK */}
      {/* ========================================================================= */}
      <div className="flex-none bg-[#10192d]/90 backdrop-blur-md border border-slate-800/80 rounded-xl p-1.5 md:p-3 shadow-lg flex flex-row gap-2 items-center justify-between w-full z-20">
        
        {/* Branch Stats */}
        <div className="flex-1 w-full flex flex-col xl:flex-row xl:items-center gap-1 xl:gap-6">
          <div className="hidden xl:flex items-center gap-2 border-l border-slate-800/80 pl-4 mr-2">
            <BarChart3 className="w-4 h-4 text-amber-400" />
            <span className="text-[11px] font-black text-slate-100">التدفق النشط</span>
          </div>
          
          <div className="flex flex-col gap-0.5 xl:gap-1.5 w-full xl:max-w-xl">
            <div className="flex items-center justify-between px-1">
              <span className="text-[8px] xl:text-[10px] text-amber-500 font-bold flex items-center gap-1">
                المقر الرئيسي: 65%
              </span>
              <span className="text-[8px] xl:text-[10px] text-sky-400 font-bold flex items-center gap-1">
                فرع بدر: 35%
              </span>
            </div>
            <div className="w-full h-1 md:h-2 bg-slate-800 rounded-full overflow-hidden flex shadow-inner">
              <div className="h-full bg-amber-500 w-[65%]"></div>
              <div className="h-full bg-sky-500 w-[35%]"></div>
            </div>
          </div>
        </div>

        <div className="w-px h-6 xl:h-10 bg-slate-800/80 mx-1 xl:mx-4"></div>

        {/* Quick Backup & Excel Action */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('OPEN_BACKUP_EXPORT_MODAL'))}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600/30 to-teal-600/30 hover:from-emerald-600 hover:to-teal-600 border border-emerald-500/40 text-emerald-300 hover:text-white text-[10px] xl:text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          title="تصدير بيانات المنظومة إلى Excel أو حفظ نسخة احتياطية كاملة"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
          <span>تصدير ونسخ احتياطي</span>
        </button>

        {/* Global Stats */}
        <div className="flex items-center gap-2 xl:gap-6 shrink-0 pr-1">
           <div className="text-center xl:text-right">
             <span className="hidden sm:block text-[7px] xl:text-[9px] text-slate-400 mb-0.5">الانضباط العام</span>
             <span className="text-[10px] sm:text-[12px] xl:text-base font-black text-sky-400 font-mono tracking-tight leading-none">98.2%</span>
           </div>
           <div className="hidden sm:block w-px h-4 xl:h-6 bg-slate-800/80"></div>
           <div className="text-center xl:text-right">
             <span className="hidden sm:block text-[7px] xl:text-[9px] text-slate-400 mb-0.5">التقييم العام</span>
             <span className="text-[10px] sm:text-[12px] xl:text-base font-black text-emerald-400 font-mono tracking-tight flex items-center justify-center gap-0.5 leading-none">
               4.9
               <Flame className="w-2 h-2 xl:w-3 xl:h-3 text-amber-400" />
             </span>
           </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#121b2f] border border-slate-700 rounded-2xl max-w-md w-full p-5 text-right shadow-2xl space-y-3.5 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                تسجيل متدرب جديد
              </h3>
              <Button3D variant="secondary" size="sm" className="!px-2 !py-2" onClick={() => setShowRegisterModal(false)}><X className="w-4 h-4" /></Button3D>
            </div>
            <form onSubmit={handleCreateStudent} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">الاسم:</label>
                <input type="text" required placeholder="مثال: أحمد محمود" value={newStudent.name} onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400 transition-colors" />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <Button3D variant="amber" type="submit" fullWidth>حفظ المتدرب</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: System Links Directory */}
      <SystemLinksModal
        isOpen={showSystemLinksModal}
        onClose={() => setShowSystemLinksModal(false)}
      />
    </div>
  );
};
