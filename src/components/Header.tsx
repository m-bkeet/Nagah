import React, { useState, useEffect, Suspense, lazy } from 'react';
import ReactDOM from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { offlineSyncQueue, OutboxSummary } from '../services/offlineSyncQueue';
import { PwaInstallPrompt } from './PwaInstallPrompt';
import { InstallPwaButton } from './InstallPwaButton';
import { ThemeQuickSwitcher } from './ThemeQuickSwitcher';

const AiAssistantsModal = lazy(() => import('./AiAssistantsModal').then((m) => ({ default: m.AiAssistantsModal })));
const PortalsQuickMenu = lazy(() => import('./PortalsQuickMenu').then((m) => ({ default: m.PortalsQuickMenu })));
const CloudQuotaMonitorModal = lazy(() => import('./CloudQuotaMonitorModal').then((m) => ({ default: m.CloudQuotaMonitorModal })));
const PlatformGuideModal = lazy(() => import('./PlatformGuideModal').then((m) => ({ default: m.PlatformGuideModal })));
const PortalControlModal = lazy(() => import('./PortalControlModal').then((m) => ({ default: m.PortalControlModal })));
const DesktopUpdateCenterModal = lazy(() => import('./DesktopUpdateCenterModal').then((m) => ({ default: m.DesktopUpdateCenterModal })));
import {
  usePortalControl,
  getClosedSummary,
  notifyPortalControlUpdated
} from '../hooks/usePortalControl';
import { getEffectiveCenterLogo, handleLogoError } from '../utils/centerLogo';
import { LogoUpdateProgressRing, UpdateProgressInfo } from './LogoUpdateProgressRing';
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
  Laptop,
  Share2,
  Download,
  ChevronDown,
  Check,
  Menu,
  RefreshCw,
  RotateCcw,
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
  Crown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Users
} from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  toggleSidebar?: () => void;
  onNavigate?: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ toggleSidebar, onNavigate }) => {
  const { user, logout, switchDemoUser } = useAuth();
  const { branches, courses, groups, trainers, trainees, activeBranchId, setActiveBranchId, settings, notifications, unreadNotifsCount, markNotificationsRead, markNotificationRead, clearAllNotifications, deleteNotification, refreshNotifications, refreshAll, setIsSearchOpen, serverIp, showToast, isAiModalOpen, setIsAiModalOpen, aiModalTab, setAiModalTab, openAiModal, isTrainerLabActive, labAttendanceCount, toggleTrainerLabSession, selectedDate, setSelectedDate, setShowDateStatsModal } = useCenter();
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
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [calendarMonthDate, setCalendarMonthDate] = useState<Date>(() => {
    const parsed = selectedDate ? new Date(`${selectedDate}T12:00:00`) : new Date();
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  });
  const [calendarDayAttendance, setCalendarDayAttendance] = useState<any[]>([]);
  const [isLoadingCalendarDay, setIsLoadingCalendarDay] = useState(false);
  const [outboxSummary, setOutboxSummary] = useState<OutboxSummary>(() => offlineSyncQueue.getSummary());
  const [isFlushingOutbox, setIsFlushingOutbox] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<{
    version: string;
    releasedAt?: string | null;
    builtAt?: string | null;
    commitSha?: string | null;
    changelog?: string[];
    releaseNotes?: string;
    downloadUrl?: string;
  } | null>(null);
  const [updateProgress, setUpdateProgress] = useState<UpdateProgressInfo | null>(null);
  const [dismissedUpdateToastPhase, setDismissedUpdateToastPhase] = useState<string | null>(null);
  const [buildMeta, setBuildMeta] = useState<{
    version: string;
    builtAt?: string | null;
  }>({ version: '1.4.1', builtAt: null });

  useEffect(() => {
    const unsub = offlineSyncQueue.subscribe((summary) => setOutboxSummary(summary));
    return unsub;
  }, []);

  // Lightweight one-shot startup check for desktop/app updates (zero background polling loops)
  useEffect(() => {
    let cancelled = false;
    const compareVer = (a: string, b: string) => {
      const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
      const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
      for (let i = 0; i < 3; i++) {
        if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
      }
      return 0;
    };

    const applyProgressPayload = (payload: any) => {
      if (cancelled || !payload || !payload.updatePhase) return;
      setUpdateProgress(payload as UpdateProgressInfo);
      if (payload.updatePhase === 'available' || payload.updatePhase === 'ready_to_install') {
        setDismissedUpdateToastPhase((prev) => (prev === payload.updatePhase ? prev : null));
      }
      if (payload.stagedVersion) {
        setAvailableUpdate((prev) => ({
          version: String(payload.stagedVersion).replace(/^v/i, ''),
          releasedAt: payload.releasedAt || prev?.releasedAt || null,
          builtAt: payload.builtAt || prev?.builtAt || null,
          changelog: Array.isArray(payload.changelog) ? payload.changelog : prev?.changelog,
          downloadUrl: payload.downloadUrl || prev?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
        }));
      }
    };

    const onCustomUpdateEvent = (evt: Event) => {
      applyProgressPayload((evt as CustomEvent).detail);
    };
    window.addEventListener('nagah-update-progress', onCustomUpdateEvent);

    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    let unsubProgress: (() => void) | undefined;
    if (desktopBridge && typeof desktopBridge.onUpdateProgress === 'function') {
      unsubProgress = desktopBridge.onUpdateProgress((payload: any) => {
        applyProgressPayload(payload);
      });
    }
    if (desktopBridge && typeof desktopBridge.getReleaseStatus === 'function') {
      desktopBridge
        .getReleaseStatus()
        .then((status: any) => {
          if (status?.updateProgress?.updatePhase) {
            applyProgressPayload(status.updateProgress);
          }
        })
        .catch(() => {});
    }

    const timer = window.setTimeout(async () => {
      try {
        // Always read lightweight static /version.json to display exact push date/time
        let manifest: any = null;
        try {
          const resp = await fetch(`/version.json?ts=${Date.now()}`, { cache: 'no-store' });
          if (resp.ok && !cancelled) {
            manifest = await resp.json().catch(() => null);
            const manifestVer = String(manifest?.version || '1.4.1').replace(/^v/i, '').trim();
            const builtAt = manifest?.builtAt || manifest?.releasedAt || null;
            setBuildMeta({ version: manifestVer || '1.4.1', builtAt });
          }
        } catch {}

        if (desktopBridge && typeof desktopBridge.checkForUpdatesSilent === 'function') {
          const res = await desktopBridge.checkForUpdatesSilent();
          if (!cancelled && res?.updateAvailable && res?.latestVersion) {
            setAvailableUpdate({
              version: String(res.latestVersion).replace(/^v/i, ''),
              releasedAt: res.releasedAt || null,
              builtAt: res.builtAt || manifest?.builtAt || manifest?.releasedAt || null,
              commitSha: manifest?.commitSha || null,
              changelog: Array.isArray(res.changelog) ? res.changelog : undefined,
              releaseNotes: res.releaseNotes,
              downloadUrl: res.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
            });
          }
          return;
        }

        if (manifest && !cancelled) {
          const latestVer = String(manifest?.version || '').replace(/^v/i, '').trim();
          const builtAt = manifest?.builtAt || manifest?.releasedAt || null;
          if (latestVer && compareVer(latestVer, '1.4.1') > 0) {
            setAvailableUpdate({
              version: latestVer,
              releasedAt: manifest?.releasedAt || builtAt,
              builtAt,
              commitSha: manifest?.commitSha || null,
              changelog: Array.isArray(manifest?.changelog) ? manifest.changelog : undefined,
              downloadUrl: manifest?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
            });
          }
        }
      } catch {}
    }, 4500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('nagah-update-progress', onCustomUpdateEvent);
      try {
        unsubProgress?.();
      } catch {}
    };
  }, []);

  const handleStartBackgroundDownload = async () => {
    setDismissedUpdateToastPhase('available');
    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    if (desktopBridge && typeof desktopBridge.downloadUpdateBackground === 'function') {
      try {
        const res = await desktopBridge.downloadUpdateBackground();
        if (res?.mode === 'external_download') {
          showToast('تم فتح صفحة تنزيل الإصدار الرسمي من GitHub Releases', 'info');
        } else {
          showToast('بدأ تنزيل التحديث في الخلفية — يمكنك متابعة عملك كالمعتاد', 'info');
        }
        return;
      } catch {}
    }
    if (availableUpdate?.downloadUrl) {
      window.open(availableUpdate.downloadUrl, '_blank', 'noopener,noreferrer');
    } else {
      setIsUpdateModalOpen(true);
    }
  };

  const handleRestartToInstallUpdate = async () => {
    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    if (desktopBridge && typeof desktopBridge.installDownloadedUpdate === 'function') {
      try {
        const res = await desktopBridge.installDownloadedUpdate();
        if (!res?.ok) {
          showToast(res?.error || 'تعذر بدء إعادة التشغيل والتثبيت', 'error');
        }
        return;
      } catch {}
    }
    setIsUpdateModalOpen(true);
  };

  const handleManualOutboxSync = async () => {
    if (isFlushingOutbox) return;
    setIsFlushingOutbox(true);
    try {
      const pruned = offlineSyncQueue.pruneStaleFailed();
      const res = await offlineSyncQueue.flushOutbox(undefined, { forceRetryAll: true, forceRetryAuthFailed: true });
      if (res.synced > 0) {
        showToast(`تمت مزامنة ${res.synced} عملية مع الخادم تلقائياً بنجاح`, 'success');
      } else if (res.failed > 0) {
        showToast(`تعذرت مزامنة ${res.failed} عملية قديمة — جاري إعادة الفحص أو يمكنك مسحها`, 'error');
      } else if (pruned > 0) {
        showToast(`تم تنظيف ${pruned} عملية قديمة متوقفة — المزامنة الآن سليمة`, 'success');
      } else {
        showToast('كل البيانات متزامنة ولا توجد عمليات معلّقة حالياً', 'info');
      }
    } catch {
      showToast('تعذرت مزامنة العمليات المعلّقة حالياً', 'error');
    } finally {
      setIsFlushingOutbox(false);
    }
  };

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
        const { GoogleDriveService } = await import('../services/googleDrive');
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

  const [compactDateLabel, setCompactDateLabel] = useState('');
  const [compactClockLabel, setCompactClockLabel] = useState('');
  const [hijriDate, setHijriDate] = useState('');

  const todayIso = React.useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, [compactDateLabel]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleString('ar-EG', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      );
      setCompactDateLabel(
        now.toLocaleDateString('ar-EG', {
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        })
      );
      setCompactClockLabel(
        now.toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit'
        })
      );
      try {
        const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
          day: 'numeric',
          month: 'short',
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

  useEffect(() => {
    if (!showCalendarModal) return;
    let cancelled = false;
    const loadDay = async () => {
      setIsLoadingCalendarDay(true);
      try {
        const rows = await api.getAttendance({
          date: selectedDate || todayIso,
          branchId: activeBranchId !== 'all' ? activeBranchId : undefined
        });
        if (!cancelled) {
          setCalendarDayAttendance(Array.isArray(rows) ? rows : []);
        }
      } catch {
        if (!cancelled) setCalendarDayAttendance([]);
      } finally {
        if (!cancelled) setIsLoadingCalendarDay(false);
      }
    };
    loadDay();
    return () => {
      cancelled = true;
    };
  }, [showCalendarModal, selectedDate, activeBranchId, todayIso]);

  const calendarDayGroups = React.useMemo(() => {
    const targetIso = selectedDate || todayIso;
    const d = new Date(`${targetIso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return [];
    const arDayMap: Record<number, string[]> = {
      0: ['الأحد', 'الاحد', 'أحد', 'احد', 'sunday', 'sun'],
      1: ['الاثنين', 'الإثنين', 'اثنين', 'إثنين', 'monday', 'mon'],
      2: ['الثلاثاء', 'ثلاثاء', 'tuesday', 'tue'],
      3: ['الأربعاء', 'الاربعاء', 'أربعاء', 'اربعاء', 'wednesday', 'wed'],
      4: ['الخميس', 'خميس', 'thursday', 'thu'],
      5: ['الجمعة', 'جمعة', 'friday', 'fri'],
      6: ['السبت', 'سبت', 'saturday', 'sat']
    };
    const tokens = arDayMap[d.getDay()] || [];
    return (groups || []).filter((g: any) => {
      if (activeBranchId !== 'all' && g.branchId && g.branchId !== activeBranchId) return false;
      const daysArr: string[] = Array.isArray(g.days)
        ? g.days
        : typeof g.scheduleDays === 'string'
        ? g.scheduleDays.split(/[,،\-\s]+/)
        : typeof g.schedule === 'string'
        ? [g.schedule]
        : [];
      const joined = `${daysArr.join(' ')} ${g.schedule || ''} ${g.daysText || ''}`.toLowerCase();
      return tokens.some((tk) => joined.includes(tk.toLowerCase()));
    });
  }, [groups, selectedDate, todayIso, activeBranchId]);

  const activeCalendarLabel = React.useMemo(() => {
    const targetIso = selectedDate || todayIso;
    const d = new Date(`${targetIso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return targetIso;
    return d.toLocaleDateString('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }, [selectedDate, todayIso]);

  const isViewingDifferentDay = Boolean(selectedDate && todayIso && selectedDate !== todayIso);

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
    <header className="shrink-0 w-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-1.5 sm:px-3 min-h-[48px] py-1 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center gap-1 sm:gap-1.5 text-slate-800 dark:text-slate-100 transition-colors shadow-xs dark:shadow-md select-none safe-top overflow-x-clip">
      {/* RIGHT ZONE (RTL Start): Sidebar Menu + Center Brand + Compact Lab Control Button */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 lg:flex-none lg:shrink-0 lg:justify-self-start">
        <button
          onClick={toggleSidebar}
          className="w-8 h-8 text-slate-600 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-400 transition-all flex items-center justify-center cursor-pointer shrink-0 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 hover:bg-amber-50/80 dark:bg-slate-800/70 dark:hover:bg-slate-800"
          title="إظهار / إخفاء القائمة الجانبية"
          aria-label="القائمة الجانبية"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 sm:gap-1.5 cursor-pointer min-w-0 flex-1 lg:flex-none" onClick={() => onNavigate?.('dashboard')}>
          <LogoUpdateProgressRing size={36} strokeWidth={2.5} sideLabelMode="beside">
            <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 p-0.5 shadow-xs border-2 border-amber-500/80 flex items-center justify-center overflow-hidden shrink-0">
              {!headerLogoFailed ? (
                <img
                  src={headerLogoSrc}
                  alt={String(settings?.centerName || 'النجاح للتدريب والاستشارات').replace(/^مركز\s+/, '').trim() || 'النجاح للتدريب والاستشارات'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover"
                  onError={handleHeaderLogoError}
                />
              ) : (
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">ن</span>
              )}
            </div>
          </LogoUpdateProgressRing>
          <div className="min-w-0 flex-1 lg:flex-none flex flex-col justify-center leading-none">
            {(() => {
              const rawName = String(settings?.centerName || 'النجاح للتدريب والاستشارات').replace(/^مركز\s+/, '').trim() || 'النجاح للتدريب والاستشارات';
              const parts = rawName.split(/\s+/);
              const primaryLine = parts.length > 1 ? parts[0] : rawName;
              const secondaryLine = parts.length > 1 ? parts.slice(1).join(' ') : 'للتدريب والاستشارات';
              return (
                <>
                  <h1 className="font-black text-[clamp(12px,3.1vw,15px)] text-slate-900 dark:text-slate-100 tracking-tight leading-[1.08] whitespace-nowrap">
                    {primaryLine}
                  </h1>
                  <div className="flex items-center gap-1 mt-0.5 min-w-0">
                    <p className="font-bold text-[clamp(8px,2vw,10.5px)] text-amber-600 dark:text-amber-400 leading-[1.15] truncate max-w-full">
                      {secondaryLine}
                    </p>
                    {typeof window !== 'undefined' && Boolean((window as any).nagahDesktop) && (
                      <span
                        className="shrink-0 inline-flex items-center gap-1 px-1.5 py-[1px] rounded bg-emerald-500/15 border border-emerald-500/35 text-[8.5px] font-black text-emerald-700 dark:text-emerald-300 leading-tight"
                        title="أنت تعمل الآن داخل تطبيق سطح المكتب المحلي (Electron)"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        سطح المكتب
                      </span>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Master Lab & Lab Notifications Button — Compact w-8 h-8 */}
        <button
          type="button"
          onPointerDown={handleLabBtnPointerDown}
          onPointerUp={handleLabBtnPointerUp}
          onPointerLeave={handleLabBtnPointerUp}
          onClick={handleLabBtnClick}
          onDoubleClick={handleLabBtnDoubleClick}
          className={`relative w-8 h-8 rounded-lg border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
            anyLocked
              ? 'bg-gradient-to-br from-rose-50 to-rose-100/90 hover:from-rose-100 hover:to-rose-200/80 text-rose-700 border-rose-400 ring-2 ring-rose-500/25 shadow-[0_2px_8px_rgba(244,63,94,0.22)] animate-pulse dark:from-rose-500/25 dark:to-rose-600/20 dark:text-rose-200 dark:border-rose-500'
              : 'bg-gradient-to-br from-emerald-50 to-teal-100/80 hover:from-emerald-100 hover:to-teal-200/80 text-emerald-700 border-emerald-300/90 shadow-[0_2px_8px_rgba(16,185,129,0.18)] dark:from-emerald-500/20 dark:to-teal-600/20 dark:hover:from-emerald-500/30 dark:hover:to-teal-600/30 dark:text-emerald-300 dark:border-emerald-500/50'
          }`}
          title={`التحكم بالمعمل وإشعارات المعمل:\n• ضغطة واحدة: فتح لوحة قفل البوابات والصلاحيات\n• ضغطتين متتاليتين: قفل/فتح المعمل فقط\n• ضغطة مطوّلة (ثانية): فتح الكل فوراً\nالحالة الآن: ${anyLocked ? `إغلاق جزئي/كلي (${[...closedSummary.closedPortals, ...closedSummary.closedPermissions].join('، ')})` : 'الكل مفتوح'} • الأجهزة المتصلة: ${labAttendanceCount}${blockedCount > 0 ? ` • محاولات مرفوضة: ${blockedCount}` : ''}`}
          aria-label="التحكم بالمعمل وإشعارات المعمل"
        >
          <Monitor className="w-3.5 h-3.5" />
          <span
            className={`absolute bottom-0.5 left-0.5 w-1.5 h-1.5 rounded-full ring-1 ring-white dark:ring-slate-900 ${
              anyLocked ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
          />
          <span
            className={`absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-white font-mono font-black text-[9px] flex items-center justify-center leading-none shadow ring-1 ring-white dark:ring-slate-900 ${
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

      {/* CENTER ZONE: Compact Laptop-Friendly Symmetry (4 Uniform w-8 Icons + Clickable Calendar Date/Clock + 4 Uniform w-8 Icons) */}
      <div className="hidden md:flex items-center justify-center gap-1 xl:gap-1.5 lg:justify-self-center shrink-0">
        {/* RIGHT OF CLOCK: 4 Identical w-8 h-8 Compact Icons */}
        {/* 1. Smart Color-Coded Branch Icon Switcher */}
        <div className="relative shrink-0" ref={branchMenuRef}>
          <button
            type="button"
            id="header-branch-select"
            onClick={() => setShowBranchMenu((prev) => !prev)}
            className={`relative w-8 h-8 rounded-lg border transition-all flex items-center justify-center cursor-pointer shadow-2xs ${activeBranchMeta.btnCls} ${showBranchMenu ? 'ring-2 ring-amber-400/50' : ''}`}
            title={`الفرع النشط: ${activeBranchMeta.label} — اضغط للتبديل بين الفروع`}
            aria-label={`الفرع النشط: ${activeBranchMeta.label}`}
          >
            <ActiveBranchIcon className="w-3.5 h-3.5" />
            <span className={`absolute -bottom-0.5 -left-0.5 w-3 h-3 rounded-full flex items-center justify-center text-white shadow-xs ring-1 ring-white dark:ring-slate-900 ${activeBranchMeta.dotCls}`}>
              <ChevronDown className="w-2 h-2" />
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
          className="w-8 h-8 rounded-lg border bg-emerald-50/90 hover:bg-emerald-100 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-800/80 flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0"
          title="النجاح بوك"
          aria-label="النجاح بوك"
        >
          <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        </button>

        {/* 3. Portals & Lab Connector Hub */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowPortalsMenu((prev) => !prev)}
            className={`w-8 h-8 rounded-lg border transition-all flex items-center justify-center shadow-2xs cursor-pointer ${
              showPortalsMenu
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-indigo-50/90 hover:bg-indigo-100 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800/80'
            }`}
            title="روابط وبوابات المركز وملف ربط المعمل"
            aria-label="روابط وبوابات المركز"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>

          {showPortalsMenu && (
            <Suspense fallback={null}>
              <PortalsQuickMenu
                isOpen={showPortalsMenu}
                onClose={() => setShowPortalsMenu(false)}
              />
            </Suspense>
          )}
        </div>

        {/* 4. Quick Search */}
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="w-8 h-8 rounded-lg border border-sky-200/90 dark:border-slate-700/80 bg-sky-50/80 hover:bg-sky-100/90 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-sky-700 dark:text-amber-400 transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
          title="بحث سريع (Ctrl + K)"
          aria-label="بحث سريع"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        {/* EXACT CENTER ANCHOR: Compact Clickable Date/Clock + Calendar Picker (نتيجة) */}
        <button
          type="button"
          onClick={() => {
            const parsed = selectedDate ? new Date(`${selectedDate}T12:00:00`) : new Date();
            if (!Number.isNaN(parsed.getTime())) setCalendarMonthDate(parsed);
            setShowCalendarModal((prev) => !prev);
          }}
          className={`flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11px] shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap ${
            isViewingDifferentDay || showCalendarModal
              ? 'bg-amber-500/15 hover:bg-amber-500/20 border-amber-500 text-amber-900 dark:text-amber-200 ring-1 ring-amber-400/40'
              : 'bg-gradient-to-b from-amber-50/70 via-white to-slate-100/90 hover:from-amber-50 hover:to-amber-100/70 dark:from-slate-800/95 dark:to-slate-900/95 dark:hover:border-amber-500/70 border-amber-300/70 hover:border-amber-400 dark:border-amber-500/35 text-slate-800 dark:text-slate-200'
          }`}
          title="اضغط لفتح النتيجة واختيار أي يوم لعرض جدوله وأعماله"
        >
          <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="flex flex-col text-right leading-none">
            <span className="font-black text-[10.5px] font-mono tabular-nums text-slate-900 dark:text-slate-100 leading-none">
              {isViewingDifferentDay
                ? new Date(`${selectedDate}T12:00:00`).toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' })
                : compactDateLabel || currentTime}
              <span className="mx-1 opacity-40">•</span>
              <span className="text-amber-700 dark:text-amber-400">{compactClockLabel}</span>
            </span>
            {hijriDate && (
              <span className="text-[8.5px] text-slate-500 dark:text-slate-400 font-bold mt-0.5 leading-none hidden xl:block">
                {isViewingDifferentDay ? `عرض يوم: ${selectedDate}` : hijriDate}
              </span>
            )}
          </div>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
        </button>

        {/* LEFT OF CLOCK: 4 Identical w-8 h-8 Compact Icons */}
        {/* 1. AI Assistant */}
        <button
          type="button"
          onClick={() => {
            setAiModalTab('manager');
            setIsAiModalOpen(true);
          }}
          className="w-8 h-8 rounded-lg border border-violet-200/90 dark:border-violet-800/70 bg-violet-50/90 hover:bg-violet-100 dark:bg-violet-950/40 dark:hover:bg-violet-900/50 text-violet-700 dark:text-amber-400 transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
          title="المساعد الذكي"
          aria-label="المساعد الذكي"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        {/* 2. Global Theme Switcher */}
        <ThemeQuickSwitcher className="!w-8 !h-8 !rounded-lg" />

        {/* 3. Platform Guide & Catalog */}
        <button
          type="button"
          onClick={() => setIsGuideModalOpen(true)}
          className="w-8 h-8 rounded-lg border border-cyan-200/90 dark:border-slate-700/80 bg-cyan-50/80 hover:bg-cyan-100/90 text-cyan-800 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 dark:text-slate-100 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-2xs"
          title="الدليل والكتالوج"
          aria-label="الدليل والكتالوج"
        >
          <BookOpen className="w-3.5 h-3.5 text-cyan-700 dark:text-amber-400" />
        </button>

        {/* 4. Cloud & Quota Monitor */}
        <button
          type="button"
          onClick={() => setIsQuotaModalOpen(true)}
          className="w-8 h-8 rounded-lg border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 dark:text-amber-300 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
          title="الكوتا"
          aria-label="الكوتا"
        >
          <Cloud className="w-3.5 h-3.5" />
        </button>

        {/* Desktop / App Available or Ready Update Button */}
        {updateProgress?.updatePhase === 'ready_to_install' ? (
          <button
            type="button"
            onClick={handleRestartToInstallUpdate}
            className="h-8 px-2.5 rounded-lg border border-emerald-400/90 bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 animate-pulse"
            title="اكتمل تحميل التحديث — اضغط لإعادة التشغيل والتثبيت الفوري"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>إعادة التشغيل للتحديث</span>
          </button>
        ) : availableUpdate && updateProgress?.updatePhase !== 'downloading' && updateProgress?.updatePhase !== 'installing' ? (
          <button
            type="button"
            onClick={handleStartBackgroundDownload}
            className="h-8 px-2.5 rounded-lg border border-amber-400/80 bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-[11px] font-black flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0"
            title={`تحديث متاح (v${availableUpdate.version}) — اضغط للتحميل في الخلفية`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>تحديث v{availableUpdate.version}</span>
          </button>
        ) : null}

        {/* Outbox Pending/Failed Auto-Sync Badge (shown only when offline items are queued) */}
        {outboxSummary.totalActive > 0 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleManualOutboxSync}
              disabled={isFlushingOutbox}
              className={`h-8 px-2 rounded-lg border text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                outboxSummary.failed > 0
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-700'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-700'
              }`}
              title={`عمليات غير متزامنة: ${outboxSummary.pending} قيد الانتظار، ${outboxSummary.failed} فشلت — اضغط للمزامنة الآن`}
            >
              <RefreshCw className={`w-3 h-3 ${isFlushingOutbox ? 'animate-spin' : ''}`} />
              <span>{outboxSummary.totalActive}</span>
              <span className="hidden xl:inline">مزامنة الآن</span>
            </button>
            {outboxSummary.failed > 0 && (
              <button
                type="button"
                onClick={() => {
                  const removed = offlineSyncQueue.clearFailed();
                  if (removed > 0) showToast(`تم مسح ${removed} عملية قديمة فاشلة`, 'info');
                }}
                className="h-8 w-6 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                title="مسح العمليات القديمة الفاشلة"
                aria-label="مسح العمليات الفاشلة"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* LEFT ZONE (RTL End): PWA Install + Compact Notifications Bell + User Account Menu */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 lg:justify-self-end">
        <div className="hidden 2xl:flex shrink-0">
          <PwaInstallPrompt />
        </div>

        {/* Mobile-only Quick Search */}
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="flex md:hidden w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors items-center justify-center shrink-0 cursor-pointer"
          title="بحث (Ctrl + K)"
          aria-label="بحث"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        {/* Mobile-only Calendar button */}
        <button
          type="button"
          onClick={() => setShowCalendarModal((prev) => !prev)}
          className="flex md:hidden w-8 h-8 rounded-lg border border-amber-300/80 bg-amber-50 dark:bg-slate-800 text-amber-700 dark:text-amber-400 items-center justify-center shrink-0 cursor-pointer"
          title="النتيجة والتاريخ"
          aria-label="النتيجة والتاريخ"
        >
          <Calendar className="w-3.5 h-3.5" />
        </button>

        {/* Colored Notifications Bell Button — Compact w-8 h-8 */}
        <div className="relative" ref={notifMenuRef}>
          <button
            type="button"
            onClick={() => {
              const next = !showNotifMenu;
              setShowNotifMenu(next);
              setConfirmClearNotifs(false);
              if (next) refreshNotifications(true);
            }}
            className={`w-8 h-8 relative transition-all cursor-pointer rounded-lg border flex items-center justify-center shrink-0 ${
              showNotifMenu
                ? 'bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/30'
                : 'bg-gradient-to-br from-amber-50 via-amber-100/90 to-orange-100/80 hover:from-amber-100 hover:to-orange-200/80 text-amber-700 border-amber-300/90 shadow-[0_2px_8px_rgba(245,158,11,0.2)] dark:from-amber-500/20 dark:via-amber-600/20 dark:to-orange-500/20 dark:hover:from-amber-500/30 dark:hover:to-orange-500/30 dark:text-amber-300 dark:border-amber-500/50 dark:shadow-[0_0_12px_rgba(245,158,11,0.18)]'
            }`}
            title="الإشعارات والتنبيهات"
            aria-label="الإشعارات والتنبيهات"
          >
            <Bell className={`w-3.5 h-3.5 ${unreadNotifsCount > 0 && !showNotifMenu ? 'text-amber-600 dark:text-amber-300' : ''}`} />
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 bg-rose-500 text-white font-mono font-black text-[9px] rounded-full flex items-center justify-center leading-none shadow ring-1 ring-white dark:ring-slate-900">
                {unreadNotifsCount > 99 ? '99+' : unreadNotifsCount}
              </span>
            )}
          </button>

          {showNotifMenu && typeof document !== 'undefined' && ReactDOM.createPortal(
            <>
              <div
                className="fixed inset-0 z-[998] bg-transparent"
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
                      const nMeta = (n as any)?.metadata || {};
                      const isPerfectScore = Boolean(
                        nMeta.isPerfectScore || /درجة نهائية\s*\(100%\)|🏆/.test(`${n.title || ''} ${n.message || ''}`)
                      );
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
                            isPerfectScore
                              ? 'bg-gradient-to-l from-amber-50 via-yellow-50/75 to-emerald-50/70 dark:from-amber-950/45 dark:via-slate-900 dark:to-emerald-950/35 border-amber-400 dark:border-amber-500/70 shadow-sm'
                              : isUnread
                              ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-600/50 shadow-xs'
                              : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isUnread && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
                              {isPerfectScore && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/40">
                                  🏆 100% مرشح لشهادة تفوق
                                </span>
                              )}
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
                                <span className={`font-bold ${isPerfectScore ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-400'}`}>
                                  {isPerfectScore ? 'فتح الاختبارات / إصدار شهادة ←' : 'فتح التفاصيل ←'}
                                </span>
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
            className="flex items-center gap-1.5 h-8 px-1.5 sm:pr-2 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 transition-all text-slate-800 dark:text-slate-200 shadow-xs cursor-pointer"
            aria-label="قائمة الحساب والأدوات"
          >
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500/20 to-amber-600/20 dark:from-amber-500/30 dark:to-amber-700/30 border border-amber-500/80 text-amber-700 dark:text-amber-300 shadow-xs flex items-center justify-center font-black text-[11px] shrink-0">
              {user?.fullName?.charAt(0) || 'م'}
            </div>
            <div className="text-right hidden sm:block max-w-[80px] xl:max-w-[115px]">
              <div className="text-[11px] font-bold leading-tight text-slate-800 dark:text-slate-200 truncate">{user?.fullName || 'مدير النظام'}</div>
            </div>
            <ChevronDown className="w-3 h-3 text-slate-500 dark:text-slate-400 hidden sm:block shrink-0" />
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

              {/* Desktop App Settings, Roles & Auto-Update Launcher */}
              <div className="py-1.5 border-b border-slate-200 dark:border-slate-700 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsUpdateModalOpen(true);
                  }}
                  className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                  title="التحقق من التحديثات وتطبيق الديسكتوب"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div className="text-right min-w-0">
                      <div className="truncate">التحقق من التحديثات (تحديث المنصة)</div>
                      {buildMeta.builtAt && (
                        <div className="text-[9.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          آخر رفع: {new Date(buildMeta.builtAt).toLocaleString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">
                    v{buildMeta.version}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    const desktopBridge = (window as any).nagahDesktop;
                    if (desktopBridge && typeof desktopBridge.openSettings === 'function') {
                      desktopBridge.openSettings();
                    } else if (onNavigate) {
                      onNavigate('settings');
                      showToast('إعدادات الديسكتوب تعمل في تطبيق الويندوز (أو اختصار: Ctrl + Shift + Alt + S)', 'info');
                    }
                  }}
                  className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="فتح لوحة إعدادات الديسكتوب والشبكة المحلية والتحديثات (Ctrl + Shift + Alt + S)"
                >
                  <div className="flex items-center gap-2">
                    <Laptop className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>إعدادات الديسكتوب والشبكة</span>
                  </div>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    Ctrl+Shift+Alt+S
                  </span>
                </button>
              </div>

              <div className="pt-1.5 space-y-1">
                {onNavigate && (
                  <button
                    onClick={() => {
                      onNavigate('public_home');
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-2 py-1.5 px-2 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>الرئيسية (تبديل البوابات)</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                  }}
                  className="w-full flex items-center gap-2 py-1.5 px-2 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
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
      {isAiModalOpen && (
        <Suspense fallback={null}>
          <AiAssistantsModal
            isOpen={isAiModalOpen}
            onClose={() => setIsAiModalOpen(false)}
            initialTab={aiModalTab}
          />
        </Suspense>
      )}

      {/* Cloud & Quota Monitor Modal */}
      {isQuotaModalOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <Suspense fallback={null}>
          <CloudQuotaMonitorModal
            isOpen={isQuotaModalOpen}
            onClose={() => setIsQuotaModalOpen(false)}
            showToast={showToast}
          />
        </Suspense>,
        document.body
      )}

      {/* Platform Guide & Auto-Updating PDF Catalog Modal */}
      {isGuideModalOpen && (
        <Suspense fallback={null}>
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
            canEditAdminGuide={user?.role === 'super_admin' || user?.role === 'admin'}
            onSavedSettings={() => {
              refreshAll().catch(() => {});
              showToast('تم حفظ تحديثات الدليل والأكواد السرية بنجاح ✅', 'success');
            }}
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
              traineesCount: trainees?.length || 0,
              adminPasscode: settings?.adminPasscode,
              trainerPasscode: settings?.trainerPasscode,
              labPasscode: settings?.labPasscode,
              labSetupTapCount: settings?.labSetupTapCount,
              homeSecretTapCount: settings?.homeSecretTapCount,
              customGuideTitle: settings?.customGuideTitle,
              customGuideNotes: settings?.customGuideNotes,
              customGuideItems: settings?.customGuideItems,
              includeAdminSecrets: user?.role === 'super_admin' || user?.role === 'admin'
            }}
          />
        </Suspense>
      )}
        {/* Portal & Permissions Control Modal */}
        {isPortalControlOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
          <Suspense fallback={null}>
            <PortalControlModal
              isOpen={isPortalControlOpen}
              onClose={() => setIsPortalControlOpen(false)}
              onLabSynced={(openState) => {
                toggleTrainerLabSession(activeBranchId, user?.name || 'الإدارة', openState);
              }}
              showToast={showToast}
            />
          </Suspense>,
          document.body
        )}

        {/* Interactive Calendar Date Picker (نتيجة الأيام وعرض أعمال اليوم المختار) */}
        {showCalendarModal && typeof document !== 'undefined' && ReactDOM.createPortal(
          <div
            dir="rtl"
            className="fixed inset-0 z-[1000] bg-transparent flex items-start justify-center pt-14 px-3 pb-4 overflow-y-auto"
            onClick={() => setShowCalendarModal(false)}
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Calendar Top Header */}
              <div className="px-4 py-3 bg-gradient-to-l from-amber-500/15 via-amber-50 to-white dark:from-amber-500/20 dark:via-slate-900 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-black text-slate-900 dark:text-white truncate">نتيجة الأيام واستعراض الأعمال</h3>
                    <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 truncate">
                      {hijriDate || activeCalendarLabel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(todayIso);
                      setCalendarMonthDate(new Date());
                      window.dispatchEvent(new CustomEvent('nagah_select_date', { detail: { date: todayIso } }));
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    اليوم
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCalendarModal(false)}
                    className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
                    aria-label="إغلاق النتيجة"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Month Switcher + 7-Day Grid */}
              <div className="p-3.5 space-y-2.5">
                {(() => {
                  const year = calendarMonthDate.getFullYear();
                  const month = calendarMonthDate.getMonth();
                  const monthTitle = calendarMonthDate.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
                  const firstDay = new Date(year, month, 1);
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  // Week starts Saturday (6 -> 0, 0 -> 1, ..., 5 -> 6)
                  const startOffset = (firstDay.getDay() + 1) % 7;
                  const cells: Array<{ day: number; iso: string } | null> = [];
                  for (let i = 0; i < startOffset; i++) cells.push(null);
                  for (let d = 1; d <= daysInMonth; d++) {
                    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    cells.push({ day: d, iso });
                  }
                  const weekDays = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setCalendarMonthDate(new Date(year, month - 1, 1))}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                          title="الشهر السابق"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <span className="text-xs font-black text-slate-900 dark:text-white">{monthTitle}</span>
                        <button
                          type="button"
                          onClick={() => setCalendarMonthDate(new Date(year, month + 1, 1))}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                          title="الشهر التالي"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center">
                        {weekDays.map((wd) => (
                          <div key={wd} className="text-[10px] font-bold text-slate-400 py-1">
                            {wd}
                          </div>
                        ))}
                        {cells.map((cell, idx) => {
                          if (!cell) return <div key={`empty-${idx}`} />;
                          const isSelected = (selectedDate || todayIso) === cell.iso;
                          const isToday = todayIso === cell.iso;
                          return (
                            <button
                              key={cell.iso}
                              type="button"
                              onClick={() => {
                                setSelectedDate(cell.iso);
                                window.dispatchEvent(new CustomEvent('nagah_select_date', { detail: { date: cell.iso } }));
                              }}
                              className={`h-8 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                                  : isToday
                                  ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 ring-1 ring-amber-400'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {cell.day}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}

                {/* Selected Day Summary */}
                <div className="mt-2 pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 truncate">
                      📅 {activeCalendarLabel}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0">
                      {selectedDate || todayIso}
                    </span>
                  </div>

                  {/* Quick Counters for Selected Day */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">
                      <div className="text-sm font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {isLoadingCalendarDay ? '...' : calendarDayAttendance.filter((a: any) => a.status === 'present' || a.status === 'late').length}
                      </div>
                      <div className="text-[10px] font-bold text-emerald-600/90 dark:text-emerald-400">حضور مسجّل</div>
                    </div>
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 p-2 text-center">
                      <div className="text-sm font-black text-rose-700 dark:text-rose-300 tabular-nums">
                        {isLoadingCalendarDay ? '...' : calendarDayAttendance.filter((a: any) => a.status === 'absent').length}
                      </div>
                      <div className="text-[10px] font-bold text-rose-600/90 dark:text-rose-400">غياب</div>
                    </div>
                    <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 p-2 text-center">
                      <div className="text-sm font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                        {calendarDayGroups.length}
                      </div>
                      <div className="text-[10px] font-bold text-indigo-600/90 dark:text-indigo-400">مجموعات اليوم</div>
                    </div>
                  </div>

                  {/* Scheduled Groups on Picked Day */}
                  {calendarDayGroups.length > 0 && (
                    <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                      {calendarDayGroups.slice(0, 6).map((g: any) => (
                        <div
                          key={g.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-[11px]"
                        >
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate flex items-center gap-1.5">
                            <Users className="w-3 h-3 text-indigo-500 shrink-0" />
                            {g.name}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                            {g.startTime || g.time || ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Quick Jump Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCalendarModal(false);
                        onNavigate?.('dashboard');
                        setShowDateStatsModal(true);
                      }}
                      className="py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black transition-all cursor-pointer"
                    >
                      عرض إحصائيات هذا اليوم
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCalendarModal(false);
                        onNavigate?.('interactive_sessions');
                        window.setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('nagah_select_date', { detail: { date: selectedDate || todayIso } }));
                        }, 80);
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-[11px] font-black transition-all cursor-pointer"
                    >
                      فتح المعمل / الحضور
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* Desktop Update Center Modal */}
      {isUpdateModalOpen && (
        <Suspense fallback={null}>
          <DesktopUpdateCenterModal
            isOpen={isUpdateModalOpen}
            onClose={() => setIsUpdateModalOpen(false)}
            onShowToast={showToast}
            initialUpdateInfo={availableUpdate}
          />
        </Suspense>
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
      {/* Light Non-Blocking Update & Restart Notification Toast */}
      {typeof document !== 'undefined' &&
        (() => {
          const activePhase = updateProgress?.updatePhase || (availableUpdate ? 'available' : 'idle');
          const ver = String(updateProgress?.stagedVersion || availableUpdate?.version || '').replace(/^v/i, '');
          const showAvailableToast =
            Boolean(availableUpdate) &&
            activePhase === 'available' &&
            dismissedUpdateToastPhase !== 'available';
          const showReadyToast =
            activePhase === 'ready_to_install' &&
            dismissedUpdateToastPhase !== 'ready_to_install';

          if (!showAvailableToast && !showReadyToast) return null;

          return ReactDOM.createPortal(
            <div
              dir="rtl"
              className="fixed bottom-4 left-4 z-[995] max-w-[330px] pointer-events-auto animate-fadeIn no-print"
            >
              {showReadyToast ? (
                <div className="flex items-center gap-2 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-emerald-400/80 dark:border-emerald-500/60 shadow-xl backdrop-blur-md px-3 py-2">
                  <button
                    type="button"
                    onClick={handleRestartToInstallUpdate}
                    className="flex items-center gap-2.5 text-right flex-1 min-w-0 cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11.5px] font-black text-slate-900 dark:text-white truncate">
                        التحديث {ver ? `v${ver}` : ''} جاهز للتثبيت
                      </span>
                      <span className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 truncate">
                        اضغط لإعادة التشغيل والتثبيت الفوري
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedUpdateToastPhase('ready_to_install')}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
                    title="إخفاء الإشعار"
                    aria-label="إخفاء الإشعار"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-amber-400/80 dark:border-amber-500/50 shadow-xl backdrop-blur-md px-3 py-2">
                  <button
                    type="button"
                    onClick={handleStartBackgroundDownload}
                    className="flex items-center gap-2.5 text-right flex-1 min-w-0 cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      <Download className="w-3.5 h-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11.5px] font-black text-slate-900 dark:text-white truncate">
                        يتوفر تحديث جديد {ver ? `v${ver}` : ''}
                      </span>
                      <span className="block text-[10px] font-bold text-amber-700 dark:text-amber-300 truncate">
                        اضغط للتحميل في الخلفية دون إيقاف العمل
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedUpdateToastPhase('available')}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
                    title="لاحقاً"
                    aria-label="لاحقاً"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
