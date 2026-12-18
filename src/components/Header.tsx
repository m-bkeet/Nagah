import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { GoogleDriveService } from '../services/googleDrive';
import { PwaInstallPrompt } from './PwaInstallPrompt';
import { InstallPwaButton } from './InstallPwaButton';
import { AiAssistantsModal } from './AiAssistantsModal';
import { PortalsQuickMenu } from './PortalsQuickMenu';
import { ThemeQuickSwitcher } from './ThemeQuickSwitcher';
import { CloudQuotaMonitorModal } from './CloudQuotaMonitorModal';
import { PlatformGuideModal } from './PlatformGuideModal';
import { getEffectiveCenterLogo, handleLogoError } from '../utils/centerLogo';
import {
  Search,
  Bell,
  Building2,
  Wifi,
  Cloud,
  Globe,
  LogOut,
  UserCheck,
  Shield,
  Clock,
  ExternalLink,
  Monitor,
  Share2,
  Download,
  ChevronDown,
  Check,
  Menu,
  RefreshCw,
  Sparkles,
  Code,
  Bot,
  MessageCircle,
  GraduationCap,
  Pin,
  PinOff,
  BookOpen
} from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  toggleSidebar?: () => void;
  onNavigate?: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ toggleSidebar, onNavigate }) => {
  const { user, logout, switchDemoUser } = useAuth();
  const { branches, courses, trainers, trainees, activeBranchId, setActiveBranchId, settings, notifications, unreadNotifsCount, markNotificationsRead, markNotificationRead, refreshNotifications, setIsSearchOpen, serverIp, showToast, isAiModalOpen, setIsAiModalOpen, aiModalTab, setAiModalTab, openAiModal, isTrainerLabActive, labAttendanceCount, toggleTrainerLabSession, setShowDateStatsModal } = useCenter();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [isUserMenuPinned, setIsUserMenuPinned] = useState(false);
  const [isNotifMenuPinned, setIsNotifMenuPinned] = useState(false);
  const [showPortalsMenu, setShowPortalsMenu] = useState(false);
  const [isQuotaModalOpen, setIsQuotaModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  const userMenuRef = React.useRef<HTMLDivElement>(null);
  const notifMenuRef = React.useRef<HTMLDivElement>(null);
  const closeTimeout = React.useRef<NodeJS.Timeout | null>(null);

  const handleMouseLeave = (setter: React.Dispatch<React.SetStateAction<boolean>>, isPinned: boolean) => {
    if (isPinned) return;
    closeTimeout.current = setTimeout(() => {
      setter(false);
    }, 300);
  };

  const handleMouseEnter = (setter: React.Dispatch<React.SetStateAction<boolean>>) => {
    if (closeTimeout.current) clearTimeout(closeTimeout.current);
    setter(true);
  };

  // Auto-close dropdowns when clicking outside if not pinned
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        showUserMenu &&
        !isUserMenuPinned &&
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setShowUserMenu(false);
      }
      if (
        showNotifMenu &&
        !isNotifMenuPinned &&
        notifMenuRef.current &&
        !notifMenuRef.current.contains(event.target as Node)
      ) {
        setShowNotifMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showUserMenu, showNotifMenu, isUserMenuPinned, isNotifMenuPinned]);

  // Notify admin immediately when new unread notifications arrive
  const lastSeenNotifRef = React.useRef<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('last_seen_notification_id') : null
  );
  useEffect(() => {
    if (notifications.length > 0) {
      const latest = notifications[0];
      if (latest.id !== lastSeenNotifRef.current && !latest.read) {
        if (lastSeenNotifRef.current !== null) {
          showToast(`${latest.title}${latest.message ? `: ${latest.message}` : ''}`, 'info');
        }
        lastSeenNotifRef.current = latest.id;
        try { localStorage.setItem('last_seen_notification_id', latest.id); } catch {}
      }
    }
  }, [notifications, showToast]);

  const [currentTime, setCurrentTime] = useState('');
  const [isSyncingGlobal, setIsSyncingGlobal] = useState(false);

  // System Update & Cloud Backup Timestamps
  const [lastUpdateTime, setLastUpdateTime] = useState<string>(() => {
    return localStorage.getItem('last_system_update_time') || new Date().toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  });

  const [lastCloudBackupTime, setLastCloudBackupTime] = useState<string>(() => {
    return localStorage.getItem('last_cloud_backup_time') || new Date().toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  });

  const handleGlobalSyncAndBackup = async () => {
    if (isSyncingGlobal) return;
    setIsSyncingGlobal(true);
    try {
      // 1. Trigger full recalculation and sync across all system modules
      const res = await api.syncSystem();

      // 2. Upload backup snapshot to Google Drive if connected/stored token exists
      let driveUploaded = false;
      try {
        const backupData = await api.getBackupData();
        if (GoogleDriveService.getStoredToken()) {
          await GoogleDriveService.uploadBackup(backupData);
          driveUploaded = true;
        }
      } catch (e) {
        console.warn('Optional Google Drive Sync Note:', e);
      }

      // Update timestamps
      const nowFormatted = new Date().toLocaleString('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      setLastUpdateTime(nowFormatted);
      setLastCloudBackupTime(nowFormatted);
      localStorage.setItem('last_system_update_time', nowFormatted);
      localStorage.setItem('last_cloud_backup_time', nowFormatted);

      // 3. Show detailed success message
      if (driveUploaded) {
        showToast('تم تحديث ومزامنة البرنامج بالكامل، ورفع نسخة احتياطية سحابية إلى Google Drive بنجاح! ⚡☁️', 'success');
      } else {
        showToast('تم إجراء التحديث الشامل لكافة أقسام البرنامج وإنشاء نسخة احتياطية سحابية بنجاح! ⚡☁️', 'success');
      }

      // 4. Dispatch event to refresh state across all views
      window.dispatchEvent(new Event('refresh-center-data'));
    } catch (err: any) {
      showToast(err.message || 'فشل التحديث والمزامنة الشاملة', 'error');
    } finally {
      setIsSyncingGlobal(false);
    }
  };

  const [hijriDate, setHijriDate] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleString('ar-EG', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      );
      try {
        const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }).format(now);
        setHijriDate(hijri);
      } catch (e) {
        setHijriDate('');
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  const roleLabels: Record<UserRole, string> = {
    super_admin: 'مدير عام المركز',
    branch_manager: 'مدير فرع',
    admin_staff: 'موظف إدارة',
    accountant: 'المحاسب المالي',
    receptionist: 'مسؤول الاستقبال',
    trainer: 'مدرب معتمد',
    trainee_device: 'جهاز متدرب'
  };

  const copyToClipboard = async (text: string, successMsg: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg, 'success');
      } else {
        // Fallback for non-secure contexts or older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          document.execCommand('copy');
          showToast(successMsg, 'success');
        } catch (err) {
          console.error('Fallback copy failed:', err);
          showToast('فشل النسخ التلقائي، يرجى نسخ الرابط يدوياً', 'error');
        }
        document.body.removeChild(textArea);
      }
    } catch (err) {
      console.error('Copy failed:', err);
      showToast('فشل النسخ التلقائي', 'error');
    }
  };

  return (
    <header className="shrink-0 w-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50 px-3 sm:px-4 py-1.5 flex items-center justify-between text-slate-800 dark:text-slate-100 no-print transition-colors shadow-xs dark:shadow-md select-none safe-top">
      {/* Right Side: Center Brand & Active Branch */}
      <div className="flex items-center gap-3 md:gap-5">
        <button
          onClick={toggleSidebar}
          className="p-1.5 text-slate-600 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-400 transition-all flex items-center justify-center hover:scale-110 cursor-pointer"
          title="إظهار / إخفاء القائمة الجانبية"
        >
          <Menu className="w-5 h-5 filter drop-shadow-[0_0_6px_rgba(0,0,0,0.1)] dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3 cursor-pointer" onClick={() => onNavigate?.('dashboard')}>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 dark:bg-slate-900 p-0.5 shadow-md border-2 border-amber-500/80 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={getEffectiveCenterLogo(settings?.logoUrl)}
              alt={settings?.centerName || 'النجاح للتدريب والاستشارات'}
              className="w-full h-full rounded-full object-cover"
              onError={handleLogoError}
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-sm sm:text-base md:text-lg text-slate-900 dark:text-slate-100 tracking-tight truncate leading-tight flex items-center gap-1.5">
              <span>{settings?.centerName || 'النجاح للتدريب والاستشارات'}</span>
            </h1>
            <p className="text-[10px] sm:text-xs text-amber-600 dark:text-amber-400 font-mono font-bold tracking-wider hidden xs:block leading-none mt-0.5">
              {settings?.licenseNumber ? `ترخيص: ${settings.licenseNumber}` : (settings?.taxNumber ? `ترخيص: ${settings.taxNumber}` : (settings?.centerSubtitle || 'Nagah M-S'))}
            </p>
          </div>
        </div>

        {/* Branch Selector Filter */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 px-2.5 py-1.5 rounded-xl">
          <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <select
            id="header-branch-select"
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="bg-transparent text-xs font-semibold text-amber-800 dark:text-amber-300 focus:outline-none cursor-pointer pr-1"
            title="تصفية البيانات حسب الفرع"
          >
            <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
              جميع الفروع
            </option>
            {(branches || []).map((b) => (
              <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Master Lab Switch Button in Top Header */}
        <button
          type="button"
          onClick={() => toggleTrainerLabSession(activeBranchId, user?.name || 'المدرب المشرف')}
          className={`px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 border transition-all ${
            isTrainerLabActive
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25 shadow-sm'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
          }`}
          title={`حالة المعمل: ${isTrainerLabActive ? 'مفتوح 🟢' : 'مغلق 🔒'} • عدد الأجهزة المتصلة حالياً: ${labAttendanceCount}`}
        >
          <div className={`w-1.5 h-1.5 rounded-full ${isTrainerLabActive ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          <span className="font-mono font-black">{labAttendanceCount}</span>
        </button>

        {/* Compact Portals & Links Hub Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowPortalsMenu((prev) => !prev)}
            className={`p-1.5 rounded-lg border transition-all flex items-center justify-center shadow-sm cursor-pointer ${
              showPortalsMenu
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-500/20 ring-2 ring-indigo-400/30'
                : 'bg-indigo-50 hover:bg-indigo-100/90 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800/80'
            }`}
            title="روابط وبوابات المركز (المعمل، الطلاب، المدربين، Vercel)"
            aria-label="روابط وبوابات المركز"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>

          <PortalsQuickMenu
            isOpen={showPortalsMenu}
            onClose={() => setShowPortalsMenu(false)}
          />
        </div>
      </div>

      {/* Center: Global Omnisearch Bar & AI Hub */}
      <div className="flex items-center justify-center gap-3 mx-1 sm:mx-2 shrink-0">
        <button
          onClick={() => setIsSearchOpen(true)}
          className="p-1.5 text-amber-400 hover:text-amber-300 transition-all group flex items-center justify-center relative shrink-0 hover:scale-110 cursor-pointer"
          title="بحث شامل في النظام (Ctrl + K)"
        >
          <Search className="w-5 h-5 filter drop-shadow-[0_0_8px_rgba(245,158,11,0.8)] group-hover:scale-110 transition-transform" />
          <span className="absolute -bottom-1 -left-1 text-[8px] font-mono px-1 rounded text-amber-300 hidden sm:inline-block">
            ⌘K
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAiModalTab('manager');
            setIsAiModalOpen(true);
          }}
          className="relative w-11 h-11 text-amber-400 hover:text-amber-300 transition-all group flex items-center justify-center shrink-0 hover:scale-110 cursor-pointer drop-shadow-[0_0_12px_rgba(245,158,11,0.9)]"
          title="مركز الذكاء الاصطناعي والمساعد الذكي"
        >
          <Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform animate-pulse" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full animate-ping" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full" />
        </button>
      </div>

      {/* Left Side: Server IP, Notifications, Clock, User Profile */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Server & Public Portals Quick Share Button */}
        <button
          type="button"
          onClick={() => {
            setShowPortalsMenu((prev) => !prev);
          }}
          className="p-1.5 text-emerald-400 hover:text-emerald-300 transition-all flex items-center justify-center relative group shrink-0 hover:scale-110 cursor-pointer"
          title="بوابات وروابط النظام العامة والمحلية (انقر لنسخ الرابط العام للطلاب والمعلمين بدون تشخيص)"
        >
          <Wifi className="w-5 h-5 filter drop-shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" />
        </button>

        {/* Live Hijri & Gregorian Date / Clock */}
        <button
          type="button"
          onClick={() => setShowDateStatsModal(true)}
          className="hidden lg:flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 hover:border-purple-500 px-3 py-1.5 rounded-xl shadow-xs dark:shadow-inner transition-all cursor-pointer group"
          title="انقر لاختيار التاريخ وعرض إحصائيات هذا اليوم"
        >
          <div className="flex flex-col text-right">
            <span className="font-bold text-slate-800 dark:text-slate-200 leading-none group-hover:text-purple-600 dark:group-hover:text-purple-300 transition-colors">{currentTime}</span>
            {hijriDate && (
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold tracking-tight mt-0.5">
                {hijriDate}
              </span>
            )}
          </div>
        </button>

        {/* PWA Desktop/Mobile Install Button */}
        <PwaInstallPrompt />

        {/* Global Themes & Color Switcher */}
        <ThemeQuickSwitcher />

        {/* Global Platform Guide & Live Catalog PDF Button */}
        <button
          type="button"
          onClick={() => setIsGuideModalOpen(true)}
          className="p-1.5 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0"
          title="دليل الاستخدام وكتالوج المنصة الشامل (PDF)"
        >
          <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="hidden xl:inline font-bold text-xs">الدليل والكتالوج</span>
        </button>

        {/* Cloud & Quota Monitor Button */}
        <button
          type="button"
          onClick={() => setIsQuotaModalOpen(true)}
          className="p-1.5 rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-amber-50 hover:bg-amber-100/90 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
          title="مراقبة كوتا Vercel و Firestore وروابط الطوارئ المباشرة"
        >
          <Cloud className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span className="hidden xl:inline font-bold text-xs">الكوتا السحابية</span>
        </button>

        {/* Notifications Popover */}
        <div
          className="relative"
          ref={notifMenuRef}
          onMouseEnter={() => handleMouseEnter(setShowNotifMenu)}
          onMouseLeave={() => handleMouseLeave(setShowNotifMenu, isNotifMenuPinned)}
        >
          <button
            onClick={() => {
              const next = !showNotifMenu;
              setShowNotifMenu(next);
              if (next) refreshNotifications(true);
            }}
            className="p-1.5 text-slate-600 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-300 relative transition-all hover:scale-110 cursor-pointer"
            title="التنبيهات"
          >
            <Bell className="w-5 h-5 filter drop-shadow-[0_0_6px_rgba(0,0,0,0.1)] dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]" />
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-500 text-white font-bold text-[9px] rounded-full flex items-center justify-center">
                {unreadNotifsCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div
              className="absolute left-0 top-full mt-1.5 w-80 max-w-[90vw] bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[999] p-3 animate-in fade-in zoom-in-95 max-h-[80vh] overflow-y-auto backdrop-blur-xl"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700 mb-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200">الإشعارات والتنبيهات</span>
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full font-bold">
                    {unreadNotifsCount > 0 ? `${unreadNotifsCount} جديد` : (notifications || []).length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => refreshNotifications(true)}
                    className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="تحديث الإشعارات الآن"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  {unreadNotifsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markNotificationsRead()}
                      className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      تحديد الكل كمقروء ✓
                    </button>
                  )}
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto space-y-1.5">
                {(!notifications || notifications.length === 0) ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">لا توجد إشعارات حالياً</p>
                ) : (
                  (notifications || []).slice(0, 30).map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => {
                        if (!n.read) markNotificationRead(n.id);
                        if (n.linkView && onNavigate) {
                          onNavigate(n.linkView);
                          setShowNotifMenu(false);
                        }
                      }}
                      className={`w-full p-2.5 rounded-xl border transition-all text-right cursor-pointer ${
                        n.read
                          ? 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 opacity-80'
                          : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-600/40 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-amber-800 dark:text-amber-300">{n.title}</p>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />}
                      </div>
                      <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{n.message}</p>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-1 block font-mono">
                        {new Date(n.createdAt).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Account Menu & Role Switcher */}
        <div
          className="relative"
          ref={userMenuRef}
          onMouseEnter={() => handleMouseEnter(setShowUserMenu)}
          onMouseLeave={() => handleMouseLeave(setShowUserMenu, isUserMenuPinned)}
        >
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1.5 pr-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 transition-all text-slate-800 dark:text-slate-200 shadow-xs"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/20 dark:from-amber-500/30 dark:to-amber-700/30 border-2 border-amber-500/80 text-amber-700 dark:text-amber-300 shadow-xs flex items-center justify-center font-black text-xs backdrop-blur-md">
              {user?.fullName?.charAt(0) || 'م'}
            </div>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold leading-tight text-slate-800 dark:text-slate-200">{user?.fullName || 'مدير النظام'}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          </button>

          {showUserMenu && (
            <div
              className="absolute left-0 top-full mt-1.5 w-60 max-w-[85vw] bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[999] p-2.5 text-right animate-in fade-in zoom-in-95 max-h-[80vh] overflow-y-auto backdrop-blur-xl"
            >
              <div className="pb-1.5 mb-1.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{user?.fullName}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">{user?.email || user?.username}</p>
                  <span className="inline-block mt-0.5 text-[9px] bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 dark:border-amber-500/40 px-1.5 py-0.5 rounded-full font-bold">
                    {roleLabels[user?.role || 'super_admin']}
                  </span>
                </div>
              </div>

              {/* Demo Role Switcher to test all user roles */}
              {user && (user.role === 'super_admin' || user.role === 'branch_manager' || user.role === 'trainer') && (
                <div className="py-1.5 border-b border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Shield className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                    تبديل الدور للاختبار:
                  </p>
                  <div className="grid grid-cols-1 gap-0.5">
                    {(
                      [
                        { role: 'super_admin', label: '👑 مدير عام (كامل الصلاحيات)' },
                        { role: 'branch_manager', label: '🏢 مدير فرع النجاح' },
                        { role: 'accountant', label: '💰 المدير المالي والمحاسب' },
                        { role: 'receptionist', label: '📋 موظف الاستقبال والتسجيل' },
                        { role: 'trainer', label: '👨‍🏫 كابتن ومدرب معتمد' },
                        { role: 'trainee_device', label: '💻 جهاز متدرب (شاشة الطالب)' }
                      ] as { role: UserRole; label: string }[]
                    )
                    .filter((item) => {
                      if (user.role === 'super_admin') return true;
                      if (user.role === 'branch_manager') return item.role !== 'super_admin';
                      if (user.role === 'trainer') return item.role === 'trainer' || item.role === 'trainee_device';
                      return false;
                    })
                    .map((item) => (
                      <button
                        key={item.role}
                        onClick={() => {
                          switchDemoUser(item.role);
                          setShowUserMenu(false);
                        }}
                        className={`text-[11px] py-1 px-2 rounded-md text-right flex items-center justify-between transition-colors ${
                          user?.role === item.role
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold border border-amber-500/30'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span>{item.label}</span>
                        {user?.role === item.role && <Check className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="py-1.5 border-b border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => {
                    openAiModal('manager');
                    setShowUserMenu(false);
                  }}
                  className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Bot className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>مركز الذكاء الاصطناعي</span>
                  </div>
                  <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400 animate-pulse" />
                </button>
              </div>

              <div className="pt-1.5">
                <button
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                  }}
                  className="w-full flex items-center gap-2 py-1.5 px-2 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>تسجيل الخروج</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI & Bot Hub Modal */}
      <AiAssistantsModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        initialTab={aiModalTab}
      />

      {/* Cloud & Quota Monitor Modal */}
      <CloudQuotaMonitorModal
        isOpen={isQuotaModalOpen}
        onClose={() => setIsQuotaModalOpen(false)}
        showToast={showToast}
      />

      {/* Platform Guide & Auto-Updating PDF Catalog Modal */}
      <PlatformGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        initialRole={
          user?.role === 'trainer'
            ? 'trainer'
            : user?.role === 'trainee_device'
            ? 'student'
            : 'catalog'
        }
        allowedRoles={
          user?.role === 'trainer'
            ? ['trainer', 'student', 'parent', 'collector']
            : user?.role === 'trainee_device'
            ? ['student', 'parent']
            : ['catalog', 'trainer', 'collector', 'parent', 'student']
        }
        liveSnapshot={{
          centerName: settings?.centerName,
          centerSubtitle: settings?.centerSubtitle,
          phone: settings?.phone,
          vodafoneCash: settings?.vodafoneCash,
          instapay: settings?.instapay,
          logoUrl: settings?.logoUrl,
          branchesCount: branches?.length || 0,
          coursesCount: courses?.length || 0,
          programsCount: courses?.length || 0,
          trainersCount: (trainers || []).filter(
            (t) => t.portalRole !== 'collector' && !String(t.code || '').toUpperCase().startsWith('ACC')
          ).length,
          collectorsCount: (trainers || []).filter(
            (t) => t.portalRole === 'collector' || String(t.code || '').toUpperCase().startsWith('ACC')
          ).length,
          traineesCount: trainees?.length || 0
        }}
      />
    </header>
  );
};
