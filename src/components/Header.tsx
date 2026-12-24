import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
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
import { PortalControlModal } from './PortalControlModal';
import {
  usePortalControl,
  getClosedSummary,
  notifyPortalControlUpdated
} from '../hooks/usePortalControl';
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
  BookOpen,
  X,
  Trash2,
  Layers,
  MapPin,
  Landmark,
  Crown
} from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  toggleSidebar?: () => void;
  onNavigate?: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ toggleSidebar, onNavigate }) => {
  const { user, logout, switchDemoUser } = useAuth();
  const { branches, courses, trainers, trainees, activeBranchId, setActiveBranchId, settings, notifications, unreadNotifsCount, markNotificationsRead, markNotificationRead, clearAllNotifications, deleteNotification, refreshNotifications, setIsSearchOpen, serverIp, showToast, isAiModalOpen, setIsAiModalOpen, aiModalTab, setAiModalTab, openAiModal, isTrainerLabActive, labAttendanceCount, toggleTrainerLabSession, setShowDateStatsModal } = useCenter();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [confirmClearNotifs, setConfirmClearNotifs] = useState(false);
  const [isUserMenuPinned, setIsUserMenuPinned] = useState(false);
  const [isNotifMenuPinned, setIsNotifMenuPinned] = useState(false);
  const [showPortalsMenu, setShowPortalsMenu] = useState(false);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const branchMenuRef = React.useRef<HTMLDivElement>(null);
  const [isQuotaModalOpen, setIsQuotaModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isPortalControlOpen, setIsPortalControlOpen] = useState(false);

  useEffect(() => {
    if (!showBranchMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (branchMenuRef.current && !branchMenuRef.current.contains(e.target as Node)) {
        setShowBranchMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showBranchMenu]);

  const getBranchMeta = (branchId: string, name?: string, index = 0) => {
    if (branchId === 'all') {
      return {
        label: 'جميع الفروع',
        Icon: Building2,
        btnCls:
          'bg-gradient-to-br from-amber-50 to-orange-100/80 hover:from-amber-100 hover:to-orange-200/80 text-amber-700 border-amber-300/90 dark:from-amber-500/20 dark:to-orange-500/20 dark:hover:from-amber-500/30 dark:text-amber-300 dark:border-amber-500/50',
        badgeCls: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        dotCls: 'bg-amber-500'
      };
    }
    const lower = String(name || '').toLowerCase();
    if (lower.includes('النجاح') || lower.includes('رئيس') || lower.includes('nagah') || index === 0) {
      return {
        label: name || 'فرع النجاح',
        Icon: Landmark,
        btnCls:
          'bg-gradient-to-br from-purple-100/90 to-violet-100/90 hover:from-purple-200/80 hover:to-violet-200/80 text-purple-700 border-purple-400/90 dark:from-purple-500/25 dark:to-violet-600/25 dark:hover:from-purple-500/35 dark:text-purple-200 dark:border-purple-400/60',
        badgeCls: 'bg-purple-100 text-purple-700 dark:bg-purple-500/25 dark:text-purple-300',
        dotCls: 'bg-purple-600'
      };
    }
    if (lower.includes('بدر') || lower.includes('badr') || index === 1) {
      return {
        label: name || 'فرع بدر',
        Icon: MapPin,
        btnCls:
          'bg-gradient-to-br from-teal-100/90 to-cyan-100/90 hover:from-teal-200/80 hover:to-cyan-200/80 text-teal-700 border-teal-400/90 dark:from-teal-500/25 dark:to-cyan-600/25 dark:hover:from-teal-500/35 dark:text-teal-200 dark:border-teal-400/60',
        badgeCls: 'bg-teal-100 text-teal-700 dark:bg-teal-500/25 dark:text-teal-300',
        dotCls: 'bg-teal-600'
      };
    }
    return {
      label: name || 'فرع',
      Icon: Crown,
      btnCls:
        'bg-gradient-to-br from-rose-100/90 to-pink-100/90 hover:from-rose-200/80 hover:to-pink-200/80 text-rose-700 border-rose-400/90 dark:from-rose-500/25 dark:to-pink-600/25 dark:hover:from-rose-500/35 dark:text-rose-200 dark:border-rose-400/60',
      badgeCls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300',
      dotCls: 'bg-rose-600'
    };
  };

  const activeBranchIndex = (branches || []).findIndex((b) => b.id === activeBranchId);
  const activeBranchObj = activeBranchIndex >= 0 ? (branches || [])[activeBranchIndex] : null;
  const activeBranchMeta = getBranchMeta(activeBranchId, activeBranchObj?.name, activeBranchIndex >= 0 ? activeBranchIndex : 0);
  const ActiveBranchIcon = activeBranchMeta.Icon;

  const effectiveLogoUrl = getEffectiveCenterLogo(settings?.logoUrl);
  const [headerLogoSrc, setHeaderLogoSrc] = useState<string>(effectiveLogoUrl);
  const [headerLogoFailed, setHeaderLogoFailed] = useState(false);

  useEffect(() => {
    setHeaderLogoSrc(effectiveLogoUrl);
    setHeaderLogoFailed(false);
  }, [effectiveLogoUrl]);

  const handleHeaderLogoError = () => {
    if (headerLogoSrc !== '/logo.png') {
      setHeaderLogoSrc('/logo.png');
    } else if (headerLogoSrc !== '/icon-192.png') {
      setHeaderLogoSrc('/icon-192.png');
    } else {
      setHeaderLogoFailed(true);
    }
  };

  const { control: portalControl, refresh: refreshPortalControl } = usePortalControl(true);
  const closedSummary = getClosedSummary(portalControl);
  const labEffectivelyOpen = isTrainerLabActive && portalControl.portals.lab !== false;
  const anyLocked = !labEffectivelyOpen || closedSummary.anyClosed;
  const blockedCount = portalControl.totalBlockedAttempts || 0;

  const labClickTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const labHoldTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const labHoldTriggeredRef = React.useRef(false);

  const unlockAllQuick = async () => {
    try {
      const token =
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token');
      const res = await fetch('/api/system/portal-control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          portals: { lab: true, student: true, parent: true, trainer: true, register: true, wall: true },
          permissions: {
            allowWallPost: true,
            allowHomeworkSubmit: true,
            allowMediaUpload: true,
            allowExamStart: true,
            allowRegistration: true,
            allowProfileEdit: true
          }
        })
      });
      const data = await res.json();
      if (res.ok && data?.portals) {
        notifyPortalControlUpdated(data);
        if (!isTrainerLabActive) toggleTrainerLabSession(activeBranchId, user?.name || 'الإدارة', true);
        showToast('🟢 تم فتح المعمل وجميع البوابات والصلاحيات', 'success');
      }
    } catch {
      showToast('تعذر فتح البوابات', 'error');
    }
  };

  const handleLabBtnPointerDown = () => {
    labHoldTriggeredRef.current = false;
    if (labHoldTimerRef.current) clearTimeout(labHoldTimerRef.current);
    labHoldTimerRef.current = setTimeout(() => {
      labHoldTriggeredRef.current = true;
      if (labClickTimerRef.current) clearTimeout(labClickTimerRef.current);
      unlockAllQuick();
    }, 700);
  };

  const handleLabBtnPointerUp = () => {
    if (labHoldTimerRef.current) {
      clearTimeout(labHoldTimerRef.current);
      labHoldTimerRef.current = null;
    }
  };

  const handleLabBtnClick = () => {
    if (labHoldTriggeredRef.current) {
      labHoldTriggeredRef.current = false;
      return;
    }
    if (labClickTimerRef.current) clearTimeout(labClickTimerRef.current);
    labClickTimerRef.current = setTimeout(() => {
      setIsPortalControlOpen(true);
      labClickTimerRef.current = null;
    }, 240);
  };

  const handleLabBtnDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (labClickTimerRef.current) {
      clearTimeout(labClickTimerRef.current);
      labClickTimerRef.current = null;
    }
    toggleTrainerLabSession(activeBranchId, user?.name || 'المدرب المشرف');
    setTimeout(() => refreshPortalControl(), 300);
  };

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

  const notifPortalRef = React.useRef<HTMLDivElement>(null);

  // Auto-close dropdowns when clicking outside if not pinned
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        showUserMenu &&
        !isUserMenuPinned &&
        userMenuRef.current &&
        !userMenuRef.current.contains(target)
      ) {
        setShowUserMenu(false);
      }
      if (
        showNotifMenu &&
        !isNotifMenuPinned &&
        notifMenuRef.current &&
        !notifMenuRef.current.contains(target) &&
        (!notifPortalRef.current || !notifPortalRef.current.contains(target))
      ) {
        setShowNotifMenu(false);
        setConfirmClearNotifs(false);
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
    <div className="shrink-0 w-full sticky top-0 z-50 no-print">
    <header className="shrink-0 w-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-2.5 sm:px-4 min-h-[56px] py-1.5 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center gap-2 text-slate-800 dark:text-slate-100 transition-colors shadow-xs dark:shadow-md select-none safe-top">
      {/* RIGHT ZONE (RTL Start): Sidebar Menu + Center Brand + Bell-Sized Lab Control Button */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0 lg:justify-self-start">
        <button
          onClick={toggleSidebar}
          className="w-9 h-9 text-slate-600 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-400 transition-all flex items-center justify-center cursor-pointer shrink-0 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 hover:bg-amber-50/80 dark:bg-slate-800/70 dark:hover:bg-slate-800"
          title="إظهار / إخفاء القائمة الجانبية"
          aria-label="القائمة الجانبية"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="flex items-center gap-2 cursor-pointer min-w-0" onClick={() => onNavigate?.('dashboard')}>
          <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 p-0.5 shadow-xs border-2 border-amber-500/80 flex items-center justify-center overflow-hidden shrink-0">
            {!headerLogoFailed ? (
              <img
                src={headerLogoSrc}
                alt={String(settings?.centerName || 'النجاح للتدريب والاستشارات').replace(/^مركز\s+/, '').trim() || 'النجاح للتدريب والاستشارات'}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-contain"
                onError={handleHeaderLogoError}
              />
            ) : (
              <span className="text-sm font-black text-amber-600 dark:text-amber-400">ن</span>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-[13px] sm:text-sm md:text-[15px] text-slate-900 dark:text-slate-100 tracking-tight truncate leading-tight max-w-[135px] sm:max-w-[185px] xl:max-w-[220px]">
              {String(settings?.centerName || 'النجاح للتدريب والاستشارات').replace(/^مركز\s+/, '').trim() || 'النجاح للتدريب والاستشارات'}
            </h1>
            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold leading-none mt-0.5 hidden sm:block truncate" dir="ltr">
              {settings?.licenseNumber
                ? `ترخيص: ${settings.licenseNumber}`
                : (settings?.taxNumber
                    ? `ترخيص: ${settings.taxNumber}`
                    : (() => {
                        const raw = String(settings?.centerSubtitle || '').trim();
                        if (!raw || /nagah\s*m[\s-]*s/i.test(raw)) return 'Nagah T-C';
                        return raw;
                      })())}
            </p>
          </div>
        </div>

        {/* Master Lab & Lab Notifications Button — Sized Identically to Notifications Bell (w-9 h-9) */}
        <button
          type="button"
          onPointerDown={handleLabBtnPointerDown}
          onPointerUp={handleLabBtnPointerUp}
          onPointerLeave={handleLabBtnPointerUp}
          onClick={handleLabBtnClick}
          onDoubleClick={handleLabBtnDoubleClick}
          className={`relative w-9 h-9 rounded-xl border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
            anyLocked
              ? 'bg-gradient-to-br from-rose-50 to-rose-100/90 hover:from-rose-100 hover:to-rose-200/80 text-rose-700 border-rose-400 ring-2 ring-rose-500/25 shadow-[0_2px_8px_rgba(244,63,94,0.22)] animate-pulse dark:from-rose-500/25 dark:to-rose-600/20 dark:text-rose-200 dark:border-rose-500'
              : 'bg-gradient-to-br from-emerald-50 to-teal-100/80 hover:from-emerald-100 hover:to-teal-200/80 text-emerald-700 border-emerald-300/90 shadow-[0_2px_8px_rgba(16,185,129,0.18)] dark:from-emerald-500/20 dark:to-teal-600/20 dark:hover:from-emerald-500/30 dark:hover:to-teal-600/30 dark:text-emerald-300 dark:border-emerald-500/50'
          }`}
          title={`التحكم بالمعمل وإشعارات المعمل:\n• ضغطة واحدة: فتح لوحة قفل البوابات والصلاحيات\n• ضغطتين متتاليتين: قفل/فتح المعمل فقط\n• ضغطة مطوّلة (ثانية): فتح الكل فوراً\nالحالة الآن: ${anyLocked ? `إغلاق جزئي/كلي (${[...closedSummary.closedPortals, ...closedSummary.closedPermissions].join('، ')})` : 'الكل مفتوح'} • الأجهزة المتصلة: ${labAttendanceCount}${blockedCount > 0 ? ` • محاولات مرفوضة: ${blockedCount}` : ''}`}
          aria-label="التحكم بالمعمل وإشعارات المعمل"
        >
          <Monitor className="w-4.5 h-4.5" />
          <span
            className={`absolute bottom-1 left-1 w-2 h-2 rounded-full ring-2 ring-white dark:ring-slate-900 ${
              anyLocked ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
          />
          <span
            className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-white font-mono font-black text-[9.5px] flex items-center justify-center leading-none shadow ring-2 ring-white dark:ring-slate-900 ${
              anyLocked && blockedCount > 0
                ? 'bg-rose-600'
                : labAttendanceCount > 0
                  ? 'bg-emerald-600'
                  : 'bg-slate-500 dark:bg-slate-600'
            }`}
          >
            {anyLocked && blockedCount > 0
              ? (blockedCount > 99 ? '99+' : blockedCount)
              : (labAttendanceCount > 99 ? '99+' : labAttendanceCount)}
          </span>
        </button>
      </div>

      {/* CENTER ZONE: Exact Dead-Center Symmetry (4 Uniform Icons + Centered Date/Clock + 4 Uniform Icons) */}
      <div className="hidden md:flex items-center justify-center gap-1.5 xl:gap-2 lg:justify-self-center shrink-0">
        {/* RIGHT OF CLOCK: 4 Identical w-9 h-9 Square Icons */}
        {/* 1. Smart Color-Coded Branch Icon Switcher */}
        <div className="relative shrink-0" ref={branchMenuRef}>
          <button
            type="button"
            id="header-branch-select"
            onClick={() => setShowBranchMenu((prev) => !prev)}
            className={`relative w-9 h-9 rounded-xl border transition-all flex items-center justify-center cursor-pointer shadow-2xs ${activeBranchMeta.btnCls} ${showBranchMenu ? 'ring-2 ring-amber-400/50' : ''}`}
            title={`الفرع النشط: ${activeBranchMeta.label} — اضغط للتبديل بين الفروع`}
            aria-label={`الفرع النشط: ${activeBranchMeta.label}`}
          >
            <ActiveBranchIcon className="w-4 h-4" />
            <span className={`absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-white shadow-xs ring-1 ring-white dark:ring-slate-900 ${activeBranchMeta.dotCls}`}>
              <ChevronDown className="w-2.5 h-2.5" />
            </span>
          </button>

          {showBranchMenu && (
            <div
              dir="rtl"
              className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-1.5 z-[120] space-y-1 animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="px-2.5 py-1 text-[10px] font-black text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                تصفية حسب الفرع
              </div>
              {[
                { id: 'all', name: 'جميع الفروع', idx: -1 },
                ...(branches || []).map((b, idx) => ({ id: b.id, name: b.name, idx }))
              ].map((item) => {
                const meta = getBranchMeta(item.id, item.name, item.idx);
                const ItemIcon = meta.Icon;
                const selected = activeBranchId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveBranchId(item.id);
                      setShowBranchMenu(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white ring-1 ring-amber-400/50'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.badgeCls}`}>
                        <ItemIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{meta.label}</span>
                    </div>
                    {selected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Nagah Book */}
        <button
          type="button"
          onClick={() => onNavigate?.('nagah_book')}
          className="w-9 h-9 rounded-xl border bg-emerald-50/90 hover:bg-emerald-100 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-800/80 flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0"
          title="النجاح بوك"
          aria-label="النجاح بوك"
        >
          <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        </button>

        {/* 3. Portals & Lab Connector Hub */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowPortalsMenu((prev) => !prev)}
            className={`w-9 h-9 rounded-xl border transition-all flex items-center justify-center shadow-2xs cursor-pointer ${
              showPortalsMenu
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-indigo-50/90 hover:bg-indigo-100 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800/80'
            }`}
            title="روابط وبوابات المركز وملف ربط المعمل"
            aria-label="روابط وبوابات المركز"
          >
            <Layers className="w-4 h-4" />
          </button>

          <PortalsQuickMenu
            isOpen={showPortalsMenu}
            onClose={() => setShowPortalsMenu(false)}
          />
        </div>

        {/* 4. Quick Search */}
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="w-9 h-9 rounded-xl border border-sky-200/90 dark:border-slate-700/80 bg-sky-50/80 hover:bg-sky-100/90 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-sky-700 dark:text-amber-400 transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
          title="بحث سريع (Ctrl + K)"
          aria-label="بحث سريع"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* EXACT CENTER ANCHOR: Live Hijri & Gregorian Date / Clock */}
        <button
          type="button"
          onClick={() => setShowDateStatsModal(true)}
          className="flex items-center gap-2 h-9 px-3.5 rounded-xl bg-gradient-to-b from-amber-50/70 via-white to-slate-100/90 hover:from-amber-50 hover:to-amber-100/70 dark:from-slate-800/95 dark:to-slate-900/95 dark:hover:border-amber-500/70 border border-amber-300/70 hover:border-amber-400 dark:border-amber-500/35 text-xs text-slate-800 dark:text-slate-200 shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap"
          title="التاريخ والوقت وإحصائيات اليوم"
        >
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="flex flex-col text-right leading-none">
            <span className="font-black text-[11.5px] font-mono tabular-nums text-slate-900 dark:text-slate-100 leading-none">
              {currentTime}
            </span>
            {hijriDate && (
              <span className="text-[9.5px] text-amber-700 dark:text-amber-400 font-bold mt-0.5 leading-none">
                {hijriDate}
              </span>
            )}
          </div>
        </button>

        {/* LEFT OF CLOCK: 4 Identical w-9 h-9 Square Icons */}
        {/* 1. AI Assistant */}
        <button
          type="button"
          onClick={() => {
            setAiModalTab('manager');
            setIsAiModalOpen(true);
          }}
          className="w-9 h-9 rounded-xl border border-violet-200/90 dark:border-violet-800/70 bg-violet-50/90 hover:bg-violet-100 dark:bg-violet-950/40 dark:hover:bg-violet-900/50 text-violet-700 dark:text-amber-400 transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
          title="المساعد الذكي"
          aria-label="المساعد الذكي"
        >
          <Sparkles className="w-4 h-4" />
        </button>

        {/* 2. Global Theme Switcher */}
        <ThemeQuickSwitcher className="!w-9 !h-9 !rounded-xl" />

        {/* 3. Platform Guide & Catalog */}
        <button
          type="button"
          onClick={() => setIsGuideModalOpen(true)}
          className="w-9 h-9 rounded-xl border border-cyan-200/90 dark:border-slate-700/80 bg-cyan-50/80 hover:bg-cyan-100/90 text-cyan-800 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 dark:text-slate-100 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-2xs"
          title="الدليل والكتالوج"
          aria-label="الدليل والكتالوج"
        >
          <BookOpen className="w-4 h-4 text-cyan-700 dark:text-amber-400" />
        </button>

        {/* 4. Cloud & Quota Monitor */}
        <button
          type="button"
          onClick={() => setIsQuotaModalOpen(true)}
          className="w-9 h-9 rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 dark:text-amber-300 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
          title="مراقب الكوتا والسحابة"
          aria-label="مراقب الكوتا والسحابة"
        >
          <Cloud className="w-4 h-4" />
        </button>
      </div>

      {/* LEFT ZONE (RTL End): PWA Install + Colored Notifications Bell + User Account Menu */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 lg:justify-self-end">
        <div className="hidden xl:flex shrink-0">
          <PwaInstallPrompt />
        </div>

        {/* Mobile-only Quick Search */}
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="flex md:hidden w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors items-center justify-center shrink-0 cursor-pointer"
          title="بحث (Ctrl + K)"
          aria-label="بحث"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Colored Notifications Bell Button — Positioned Next to User Account & Matched Size to Lab Button (w-9 h-9) */}
        <div className="relative" ref={notifMenuRef}>
          <button
            type="button"
            onClick={() => {
              const next = !showNotifMenu;
              setShowNotifMenu(next);
              setConfirmClearNotifs(false);
              if (next) refreshNotifications(true);
            }}
            className={`w-9 h-9 relative transition-all cursor-pointer rounded-xl border flex items-center justify-center shrink-0 ${
              showNotifMenu
                ? 'bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/30'
                : 'bg-gradient-to-br from-amber-50 via-amber-100/90 to-orange-100/80 hover:from-amber-100 hover:to-orange-200/80 text-amber-700 border-amber-300/90 shadow-[0_2px_8px_rgba(245,158,11,0.2)] dark:from-amber-500/20 dark:via-amber-600/20 dark:to-orange-500/20 dark:hover:from-amber-500/30 dark:hover:to-orange-500/30 dark:text-amber-300 dark:border-amber-500/50 dark:shadow-[0_0_12px_rgba(245,158,11,0.18)]'
            }`}
            title="الإشعارات والتنبيهات"
            aria-label="الإشعارات والتنبيهات"
          >
            <Bell className={`w-4.5 h-4.5 ${unreadNotifsCount > 0 && !showNotifMenu ? 'text-amber-600 dark:text-amber-300' : ''}`} />
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white font-mono font-black text-[9.5px] rounded-full flex items-center justify-center leading-none shadow ring-2 ring-white dark:ring-slate-900">
                {unreadNotifsCount > 99 ? '99+' : unreadNotifsCount}
              </span>
            )}
          </button>

          {showNotifMenu && typeof document !== 'undefined' && ReactDOM.createPortal(
            <>
              <div
                className="fixed inset-0 z-[998] bg-slate-950/20 sm:bg-transparent backdrop-blur-[1px] sm:backdrop-blur-none"
                onClick={() => { setShowNotifMenu(false); setConfirmClearNotifs(false); }}
              />
              <div
                ref={notifPortalRef}
                dir="rtl"
                className="fixed inset-x-2.5 top-[60px] sm:inset-x-auto sm:left-4 sm:top-[60px] sm:w-[420px] max-h-[78vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-[999] flex flex-col overflow-hidden text-right"
              >
                {/* Header */}
                <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="text-sm font-black text-slate-900 dark:text-slate-100">الإشعارات</span>
                      {unreadNotifsCount > 0 ? (
                        <span className="text-[10px] bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-black">
                          {unreadNotifsCount} غير مقروء
                        </span>
                      ) : (
                        <span className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                          الكل مقروء
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => refreshNotifications(true)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                        title="تحديث الآن"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowNotifMenu(false); setConfirmClearNotifs(false); }}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 hover:text-rose-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                        title="إغلاق"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Filter + Actions Bar */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setNotifFilter('all')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                          notifFilter === 'all'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        الكل ({(notifications || []).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifFilter('unread')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                          notifFilter === 'unread'
                            ? 'bg-rose-500 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        جديد ({unreadNotifsCount})
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {unreadNotifsCount > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await markNotificationsRead();
                            showToast('تم تصفير عداد الإشعارات وتحديد الكل كمقروء', 'success');
                          }}
                          className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold cursor-pointer"
                        >
                          تصفير العداد ✓
                        </button>
                      )}
                      {(notifications || []).length > 0 && (
                        confirmClearNotifs ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await clearAllNotifications();
                                setConfirmClearNotifs(false);
                                showToast('تم مسح جميع الإشعارات بنجاح', 'success');
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black cursor-pointer"
                            >
                              تأكيد المسح
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmClearNotifs(false)}
                              className="px-1.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmClearNotifs(true)}
                            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 text-[10px] font-bold cursor-pointer"
                          >
                            مسح الكل
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                  {(() => {
                    const list = (notifications || []).filter((n) =>
                      notifFilter === 'unread' ? (!n.read && (n as any).isRead !== true) : true
                    );
                    if (list.length === 0) {
                      return (
                        <div className="py-10 text-center space-y-1.5">
                          <Bell className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            {notifFilter === 'unread' ? 'لا توجد إشعارات غير مقروءة حالياً' : 'لا توجد إشعارات حالياً'}
                          </p>
                        </div>
                      );
                    }
                    const typeMeta: Record<string, { label: string; cls: string }> = {
                      message: { label: 'رسالة', cls: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30' },
                      exam: { label: 'واجب / اختبار', cls: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30' },
                      login: { label: 'دخول', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
                      payment: { label: 'مالي', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
                      system: { label: 'النظام', cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30' }
                    };
                    const formatRelTime = (iso?: string) => {
                      if (!iso) return '';
                      const t = new Date(iso).getTime();
                      if (Number.isNaN(t)) return '';
                      const diffMin = Math.floor((Date.now() - t) / 60000);
                      if (diffMin < 1) return 'الآن';
                      if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
                      const diffHr = Math.floor(diffMin / 60);
                      if (diffHr < 24) return `منذ ${diffHr} ساعة`;
                      const diffDay = Math.floor(diffHr / 24);
                      return `منذ ${diffDay} يوم`;
                    };
                    return list.slice(0, 40).map((n) => {
                      const isUnread = !n.read && (n as any).isRead !== true;
                      const badge = typeMeta[String(n.type || 'system')] || typeMeta.system;
                      const fullDate = n.createdAt && !Number.isNaN(new Date(n.createdAt).getTime())
                        ? new Date(n.createdAt).toLocaleString('ar-EG', {
                            timeZone: 'Africa/Cairo',
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })
                        : 'تاريخ غير مسجل';
                      return (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-3 transition-all ${
                            isUnread
                              ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-600/50 shadow-xs'
                              : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isUnread && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
                              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${badge.cls}`}>
                                {badge.label}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {formatRelTime(n.createdAt)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNotification(n.id);
                              }}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                              title="حذف هذا الإشعار"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (isUnread) markNotificationRead(n.id);
                              if (n.linkView && onNavigate) {
                                onNavigate(n.linkView);
                                setShowNotifMenu(false);
                              }
                            }}
                            className="w-full text-right mt-1.5 cursor-pointer"
                          >
                            <p className="text-xs font-black text-slate-900 dark:text-slate-100 leading-snug">
                              {n.title}
                            </p>
                            {n.message && (
                              <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-1 leading-relaxed whitespace-pre-wrap break-words">
                                {n.message}
                              </p>
                            )}
                            <div className="flex items-center justify-between gap-2 mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                              <span className="font-mono">{fullDate}</span>
                              {n.linkView && (
                                <span className="font-bold text-amber-700 dark:text-amber-400">فتح التفاصيل ←</span>
                              )}
                            </div>
                          </button>
                        </div>
                      );
                    });
                  })()}
                </div>

                {/* Footer Shortcut to Messages & Activity Dashboard */}
                <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifMenu(false);
                      onNavigate?.('messages');
                    }}
                    className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all cursor-pointer shadow-xs"
                  >
                    فتح مركز الرسائل ولوحة متابعة اليوم ←
                  </button>
                </div>
              </div>
            </>,
            document.body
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
            className="flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 sm:pr-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 transition-all text-slate-800 dark:text-slate-200 shadow-xs"
            aria-label="قائمة الحساب والأدوات"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/20 dark:from-amber-500/30 dark:to-amber-700/30 border-2 border-amber-500/80 text-amber-700 dark:text-amber-300 shadow-xs flex items-center justify-center font-black text-xs backdrop-blur-md">
              {user?.fullName?.charAt(0) || 'م'}
            </div>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold leading-tight text-slate-800 dark:text-slate-200">{user?.fullName || 'مدير النظام'}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div
              className="absolute left-0 top-full mt-1.5 w-64 max-w-[88vw] bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[999] p-2.5 text-right animate-in fade-in zoom-in-95 max-h-[80vh] overflow-y-auto backdrop-blur-xl"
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

              {/* Mobile Quick Controls (moved out of top bar to keep mobile header uncluttered) */}
              <div className="md:hidden py-1.5 mb-1 border-b border-slate-200 dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">المظهر والألوان</span>
                  <ThemeQuickSwitcher />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsPortalControlOpen(true);
                  }}
                  className={`w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                    anyLocked
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${anyLocked ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                    <span>المعمل والبوابات</span>
                  </span>
                  <span className="font-mono text-[11px] font-black">{labAttendanceCount} جهاز</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsQuotaModalOpen(true);
                  }}
                  className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>مراقب السحابة والاستهلاك</span>
                  </span>
                </button>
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
      {isQuotaModalOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <CloudQuotaMonitorModal
          isOpen={isQuotaModalOpen}
          onClose={() => setIsQuotaModalOpen(false)}
          showToast={showToast}
        />,
        document.body
      )}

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
        {/* Portal & Permissions Control Modal */}
        {isPortalControlOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
          <PortalControlModal
            isOpen={isPortalControlOpen}
            onClose={() => setIsPortalControlOpen(false)}
            onLabSynced={(openState) => {
              toggleTrainerLabSession(activeBranchId, user?.name || 'الإدارة', openState);
            }}
            showToast={showToast}
          />,
          document.body
        )}
    </header>

    {/* Slim Non-Blocking Warning Strip when Lab or any External Portal/Permission is Closed */}
    {anyLocked && (
      <button
        type="button"
        onClick={() => setIsPortalControlOpen(true)}
        className="w-full h-7 px-3 bg-rose-600/95 hover:bg-rose-600 text-white text-[11px] font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
        dir="rtl"
        title="اضغط لفتح لوحة التحكم وإعادة فتح البوابات"
      >
        <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
        <span className="truncate">
          {!labEffectivelyOpen && closedSummary.closedPortals.length === 0
            ? 'المعمل مغلق الآن'
            : `مغلق الآن: ${[...closedSummary.closedPortals, ...closedSummary.closedPermissions].join(' • ') || 'المعمل'}`}
          {blockedCount > 0 ? ` — ${blockedCount} محاولة دخول` : ''}
        </span>
        <span className="hidden sm:inline underline opacity-90 shrink-0">تحكم</span>
      </button>
    )}
    </div>
  );
};
