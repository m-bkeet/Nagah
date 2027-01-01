import React, { useState, useEffect } from 'react';
import { normalizeSecretDigits } from '../utils/normalizeDigits';
import { readExcelFileSheets } from '../utils/excelHelper';
import { useCenter } from '../context/CenterContext';
import { ElectronicPaymentWidget } from '../components/ElectronicPaymentWidget';
import { getPublicParentPortalUrl, getPublicStudentPortalUrl } from '../utils/urlHelper';
import {
  CloudDomainEntry,
  DEFAULT_CLOUD_BASE_URL,
  getPlatformLinkSettings,
  isLocalOrPrivateUrl,
  savePlatformLinkSettings
} from '../config/platformLinks';
import { useAuth } from '../context/AuthContext';
import { ALL_PERMISSIONS } from '../utils/permissions';
import { api } from '../services/api';
import { GoogleDriveService } from '../services/googleDrive';
import { GoogleSheetsService } from '../services/googleSheets';
import { GoogleSheetsHubModal } from '../components/GoogleSheetsHubModal';
import { GoogleWorkspaceHubModal } from '../components/GoogleWorkspaceHubModal';
import { cloudDb } from '../services/cloudDatabase';
import { BackupAndMigrationCenter } from '../components/BackupAndMigrationCenter';
import { useTheme, AVAILABLE_THEMES } from '../context/ThemeContext';
import {
  pickLaptopDirectory,
  saveFullBackupToLaptop,
  readBackupFromLaptopFolder,
  renewLaptopStorage,
  getLaptopStorageStatus,
  LaptopStorageStatus
} from '../services/laptopLocalStorage';
import { downloadWindowsDiskBridgeInstaller } from '../utils/windowsDiskBridgeInstaller';
import {
  Settings,
  Building,
  Laptop,
  Save,
  Download,
  Upload,
  Database,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Cloud,
  CloudUpload,
  CloudDownload,
  Link,
  Unlink,
  Check,
  FolderGit2,
  FolderOpen,
  HardDrive,
  Key,
  Plus,
  Trash2,
  UserPlus,
  Lock,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Bot,
  GraduationCap,
  Code,
  MessageCircle,
  FileSpreadsheet,
  Video,
  FileArchive,
  Palette,
  Sun,
  Moon,
  SlidersHorizontal,
  Image as ImageIcon,
  Camera,
  Globe
} from 'lucide-react';
import { SystemSettings, GoogleDriveBackupFile, RolePermissionConfig } from '../types';

export const SettingsView: React.FC = () => {
  const { showToast, refreshAll, openAiModal, trainees } = useCenter();
  const traineesCount = Array.isArray(trainees) ? trainees.length : 0;
  const { user } = useAuth();
  const { themeConfig, currentThemeId, setThemeId, toggleDarkMode } = useTheme();
  
  const isOwnerSuperAdmin = String(user?.role || '').toLowerCase() === 'super_admin';
  // Manager-only permission validation
  const isManager = Boolean(
    user?.role === 'super_admin' ||
    user?.role === 'branch_manager' ||
    user?.role === 'admin' ||
    user?.role === 'manager' ||
    user?.username === 'admin'
  );
  const [settings, setSettings] = useState<SystemSettings>({
    centerName: 'النجاح للتدريب والاستشارات',
    phone: '01001500686',
    vodafoneCash: '01001500686',
    instapay: 'm_bkeet@instapay',
    email: 'm_bkeet@yahoo.com',
    address: 'شارع التحرير - الدقي - الجيزة',
    currency: 'ج.م',
    taxNumber: '100-293-847',
    allowOnlineRegistration: true,
    pointsPerAttendance: 5,
    pointsPerFullAttendanceBonus: 20,
    traineeCodePrefix: 'A',
    rolePermissions: []
  });

  const initialPlatformLinks = getPlatformLinkSettings();
  const [cloudDomains, setCloudDomains] = useState<CloudDomainEntry[]>(() => initialPlatformLinks.cloudDomains || []);
  const [activeCloudDomainId, setActiveCloudDomainId] = useState<string>(() => initialPlatformLinks.activeCloudDomainId || 'cloudflare');
  const [newDomainLabel, setNewDomainLabel] = useState('');
  const [newDomainUrl, setNewDomainUrl] = useState('');
  const [linkCloudUrl, setLinkCloudUrl] = useState<string>(() => initialPlatformLinks.cloudBaseUrl || DEFAULT_CLOUD_BASE_URL);
  const [linkLanUrl, setLinkLanUrl] = useState<string>(() => initialPlatformLinks.lanBaseUrl || initialPlatformLinks.localBaseUrl || 'http://localhost:3000');
  const [linkApiUrl, setLinkApiUrl] = useState<string>(() => initialPlatformLinks.apiBaseUrl || '');

  const persistDomainSettings = async (
    nextDomains: CloudDomainEntry[],
    nextActiveId: string,
    toastMsg: string
  ) => {
    const cleanLan = linkLanUrl.trim().replace(/\/+$/, '');
    const cleanApi = linkApiUrl.trim().replace(/\/+$/, '');
    const saved = savePlatformLinkSettings({
      cloudDomains: nextDomains,
      activeCloudDomainId: nextActiveId,
      lanBaseUrl: cleanLan || 'http://localhost:3000',
      localBaseUrl: cleanLan || 'http://localhost:3000',
      apiBaseUrl: cleanApi
    });
    setCloudDomains(saved.cloudDomains || []);
    setActiveCloudDomainId(saved.activeCloudDomainId || 'cloudflare');
    setLinkCloudUrl(saved.cloudBaseUrl);
    setLinkLanUrl(saved.lanBaseUrl || saved.localBaseUrl);
    setLinkApiUrl(saved.apiBaseUrl || '');
    setSettings((prev) => ({ ...prev, customDomain: saved.cloudBaseUrl }));
    try {
      await api.updateSettings({ ...settings, customDomain: saved.cloudBaseUrl });
    } catch {}
    showToast(toastMsg, 'success');
  };

  const handleToggleCloudDomain = async (domainId: string) => {
    const target = cloudDomains.find((d) => d.id === domainId);
    if (!target) return;
    const enabledCount = cloudDomains.filter((d) => d.enabled).length;
    if (target.enabled && enabledCount <= 1) {
      showToast('يجب بقاء دومين واحد على الأقل مفعّلاً لوضع السحابة.', 'error');
      return;
    }
    const nextDomains = cloudDomains.map((d) =>
      d.id === domainId ? { ...d, enabled: !d.enabled } : d
    );
    const nextActiveId =
      activeCloudDomainId === domainId && target.enabled
        ? (nextDomains.find((d) => d.enabled)?.id || 'cloudflare')
        : activeCloudDomainId;
    await persistDomainSettings(
      nextDomains,
      nextActiveId,
      target.enabled
        ? `تم إغلاق النطاق (${target.label}) وتحديث جميع الروابط تلقائياً ✓`
        : `تم فتح وتفعيل النطاق (${target.label}) ✓`
    );
  };

  const handleSelectActiveDomain = async (domainId: string) => {
    const target = cloudDomains.find((d) => d.id === domainId);
    if (!target) return;
    const nextDomains = cloudDomains.map((d) =>
      d.id === domainId ? { ...d, enabled: true } : d
    );
    await persistDomainSettings(
      nextDomains,
      domainId,
      `تم تفعيل (${target.label}) كدومين رئيسي — تم تحديث كل روابط المنصة القديمة والجديدة فوراً ✓`
    );
  };

  const handleUpdateDomainUrl = (domainId: string, nextUrl: string) => {
    setCloudDomains((prev) =>
      prev.map((d) => (d.id === domainId ? { ...d, url: nextUrl } : d))
    );
    if (domainId === activeCloudDomainId) {
      setLinkCloudUrl(nextUrl);
    }
  };

  const handleAddCustomDomain = async () => {
    const cleanUrl = newDomainUrl.trim().replace(/\/+$/, '');
    if (!cleanUrl || isLocalOrPrivateUrl(cleanUrl)) {
      showToast('أدخل رابط HTTPS عام صحيح للدومين الجديد (بدون 127.0.0.1 أو 192.168).', 'error');
      return;
    }
    const normalizedUrl = cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`;
    const id = `custom_${Date.now().toString(36)}`;
    const label = newDomainLabel.trim() || `دومين مخصص (${cloudDomains.length + 1})`;
    const nextDomains: CloudDomainEntry[] = [
      ...cloudDomains,
      { id, label, url: normalizedUrl, enabled: true, provider: 'custom' }
    ];
    setNewDomainLabel('');
    setNewDomainUrl('');
    await persistDomainSettings(
      nextDomains,
      id,
      `تمت إضافة وتفعيل الدومين الجديد (${label}) في كل روابط المنصة ✓`
    );
  };

  const handleDeleteCustomDomain = async (domainId: string) => {
    const target = cloudDomains.find((d) => d.id === domainId);
    if (!target || target.id === 'cloudflare' || target.id === 'vercel') return;
    const nextDomains = cloudDomains.filter((d) => d.id !== domainId);
    const nextActiveId =
      activeCloudDomainId === domainId
        ? (nextDomains.find((d) => d.enabled)?.id || 'cloudflare')
        : activeCloudDomainId;
    await persistDomainSettings(nextDomains, nextActiveId, `تم حذف النطاق (${target.label}) ✓`);
  };

  const handleSaveLinksAndDomains = async () => {
    const activeEntry = cloudDomains.find((d) => d.id === activeCloudDomainId) || cloudDomains.find((d) => d.enabled);
    const cleanCloud = (activeEntry?.url || linkCloudUrl).trim().replace(/\/+$/, '');
    if (!cleanCloud || isLocalOrPrivateUrl(cleanCloud)) {
      showToast('رابط السحابة العام يجب أن يكون رابط HTTPS عام صالحاً (ممنوع 127.0.0.1 أو localhost أو 192.168.x.x).', 'error');
      return;
    }
    await persistDomainSettings(
      cloudDomains,
      activeEntry?.id || activeCloudDomainId,
      'تم حفظ وتحديث جميع روابط النطاقات القديمة والجديدة فوراً ✓'
    );
  };

  const availablePermissions = ALL_PERMISSIONS;

  const handleAddCustomRole = () => {
    const roleId = 'custom_' + Date.now().toString(36).substring(4);
    const newRole: RolePermissionConfig = {
      id: roleId,
      title: 'دور جديد مخصص',
      description: 'وصف للدور الجديد والمهمات التابعة له',
      permissions: ['dashboard', 'trainees']
    };
    setSettings((prev) => ({
      ...prev,
      rolePermissions: [...(prev.rolePermissions || []), newRole]
    }));
    showToast('تمت إضافة دور جديد مخصص! يرجى كتابة اسمه وتعديل صلاحياته ثم حفظ الإعدادات.', 'info');
  };

  const handleUpdateRoleField = (index: number, field: keyof RolePermissionConfig, value: any) => {
    setSettings((prev) => {
      const copy = [...(prev.rolePermissions || [])];
      copy[index] = { ...copy[index], [field]: value };
      return { ...prev, rolePermissions: copy };
    });
  };

  const handleTogglePermission = (index: number, permId: string, checked: boolean) => {
    setSettings((prev) => {
      const copy = [...(prev.rolePermissions || [])];
      const roleItem = copy[index];
      let perms = [...roleItem.permissions];
      if (checked) {
        if (!perms.includes(permId)) perms.push(permId);
      } else {
        perms = perms.filter((p) => p !== permId);
      }
      copy[index] = { ...roleItem, permissions: perms };
      return { ...prev, rolePermissions: copy };
    });
  };

  const handleDeleteRole = (roleId: string) => {
    setSettings((prev) => ({
      ...prev,
      rolePermissions: (prev.rolePermissions || []).filter((r) => r.id !== roleId)
    }));
    showToast('تم إزالة الدور من القائمة المؤقتة، اضغط على حفظ الإعدادات لتأكيد الحذف النهائي.', 'warning');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('حجم ملف الشعار كبير، يفضل اختيار صورة أقل من 5 ميجابايت لسرعة التحميل', 'warning');
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setSettings((prev) => ({ ...prev, logoUrl: dataUrl }));
        localStorage.setItem('nagah_custom_logo', dataUrl);
        // Live update Favicon & Apple touch icon
        try {
          const iconLink = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
          if (iconLink) iconLink.href = dataUrl;
          const appleIcon = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement;
          if (appleIcon) appleIcon.href = dataUrl;
        } catch {}
        showToast('تم رفع وتعيين الشعار العام بنجاح! اضغط "حفظ الإعدادات" لتثبيته في قاعدة البيانات 🖼️✨', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    setSettings((prev) => ({ ...prev, logoUrl: '/logo.svg' }));
    localStorage.removeItem('nagah_custom_logo');
    try {
      const iconLink = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
      if (iconLink) iconLink.href = '/logo.svg';
      const appleIcon = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement;
      if (appleIcon) appleIcon.href = '/logo.svg';
    } catch {}
    showToast('تمت استعادة الشعار المعتمد الافتراضي بنجاح 🔄', 'info');
  };

  const [laptopStatus, setLaptopStatus] = useState<LaptopStorageStatus | null>(null);
  const [isLaptopBusy, setIsLaptopBusy] = useState(false);
  const [confirmRestoreLaptop, setConfirmRestoreLaptop] = useState(false);

  const refreshLaptopStatus = async () => {
    try {
      const status = await getLaptopStorageStatus();
      setLaptopStatus(status);
    } catch {}
  };

  useEffect(() => {
    refreshLaptopStatus();
    const onVaultUpdate = () => { refreshLaptopStatus(); };
    window.addEventListener('nagah-local-vault-updated', onVaultUpdate);
    return () => window.removeEventListener('nagah-local-vault-updated', onVaultUpdate);
  }, []);

  const handleSelectLocalFolder = async () => {
    setIsLaptopBusy(true);
    try {
      const res = await pickLaptopDirectory();
      if (res.cancelled) return;
      if (!res.success) {
        showToast(res.error || 'تعذر اختيار مجلد اللاب', res.needsNewTab ? 'warning' : 'error');
        return;
      }
      await refreshLaptopStatus();
      showToast(`تم ربط مجلد (${res.folderName}) بنجاح — سيتم الحفظ فيه تلقائياً.`, 'success');
      try {
        const backupData = await api.getBackupData();
        await saveFullBackupToLaptop(backupData, true);
        await refreshLaptopStatus();
      } catch {
        // Folder is already linked; background watcher will write on next cycle
      }
    } catch (err: any) {
      showToast(err.message || 'فشل ربط المجلد المحلي', 'error');
    } finally {
      setIsLaptopBusy(false);
    }
  };

  const handleSaveNowToLaptop = async () => {
    setIsLaptopBusy(true);
    try {
      const backupData = await api.getBackupData();
      const res = await saveFullBackupToLaptop(backupData, true);
      await refreshLaptopStatus();
      if (res.savedToFolder && res.folderName) {
        showToast(`تم حفظ النسخة الكاملة داخل مجلد (${res.folderName}) على اللاب وقاعدة المتصفح.`, 'success');
      } else {
        showToast('تم حفظ النسخة الكاملة في تخزين المتصفح المحلي (IndexedDB) على جهازك.', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'تعذر حفظ النسخة محلياً', 'error');
    } finally {
      setIsLaptopBusy(false);
    }
  };

  const handleRestoreFromLaptop = async () => {
    if (!confirmRestoreLaptop) {
      setConfirmRestoreLaptop(true);
      setTimeout(() => setConfirmRestoreLaptop(false), 6000);
      return;
    }
    setConfirmRestoreLaptop(false);
    setIsLaptopBusy(true);
    try {
      const data = await readBackupFromLaptopFolder();
      if (!data) {
        showToast('لا توجد نسخة محلية محفوظة في المجلد أو المتصفح بعد.', 'warning');
        return;
      }
      await api.restoreBackupData(data);
      showToast('تمت استعادة البيانات من التخزين المحلي بنجاح!', 'success');
      refreshAll();
    } catch (err: any) {
      showToast(err.message || 'فشل الاستعادة من التخزين المحلي', 'error');
    } finally {
      setIsLaptopBusy(false);
    }
  };

  const handleRenewLaptopStorage = async () => {
    setIsLaptopBusy(true);
    try {
      const latestBackup = await api.getBackupData().catch(() => null);
      const res = await renewLaptopStorage(latestBackup);
      await refreshLaptopStatus();
      if (res.archivedToFolder) {
        showToast(`تم أرشفة البيانات القديمة في (${res.archiveFilename}) داخل مجلد اللاب وتجديد المساحة بنجاح.`, 'success');
      } else if (res.downloadedFallback) {
        showToast(`تم تنزيل أرشيف (${res.archiveFilename}) على جهازك وتجديد التخزين المحلي بنجاح.`, 'success');
      } else {
        showToast(`تم تجديد وتنظيف التخزين المحلي (${res.clearedItemsCount} عنصر مؤقت).`, 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تجديد التخزين المحلي', 'error');
    } finally {
      setIsLaptopBusy(false);
    }
  };

  const [isLoading, setIsLoading] = useState(true);
  const [activeMainTab, setActiveMainTab] = useState<'backup_migration' | 'general' | 'themes' | 'roles_permissions' | 'users' | 'reset'>('backup_migration');
  const [activeAccordion, setActiveAccordion] = useState<string | null>('center_info');
  const [isSaving, setIsSaving] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState(false);
  const [isGoogleWorkspaceModalOpen, setIsGoogleWorkspaceModalOpen] = useState(false);

  // Term Rollover / Archive State (keeps reusable Course Exam Bank by default!)
  const [termArchives, setTermArchives] = useState<any[]>([]);
  const [archiveTermTitle, setArchiveTermTitle] = useState('الترم الأول 2026/2027');
  const [archiveSections, setArchiveSections] = useState({
    clearExams: false,
    clearExamResults: true,
    attendance: true,
    homeworks: true
  });
  const [archivePassword, setArchivePassword] = useState('');
  const [isArchivingTerm, setIsArchivingTerm] = useState(false);
  const [uploadingArchiveId, setUploadingArchiveId] = useState<string | null>(null);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  useEffect(() => {
    if (activeMainTab !== 'backup_migration') return;
    api.getTermArchives()
      .then((res) => {
        if (res?.success && Array.isArray(res.archives)) setTermArchives(res.archives);
      })
      .catch(() => {});
  }, [activeMainTab]);

  const handleExecuteTermArchive = async () => {
    setIsArchivingTerm(true);
    try {
      const res = await api.archiveTerm({
        termTitle: archiveTermTitle.trim() || 'فصل دراسي مؤرشف',
        clearExams: archiveSections.clearExams,
        clearExamResults: archiveSections.clearExamResults,
        clearAttendance: archiveSections.attendance,
        clearHomeworkSubmissions: archiveSections.homeworks
      });
      if (res?.success) {
        if (res.archive) setTermArchives(prev => [res.archive, ...prev]);
        setShowArchiveConfirm(false);
        showToast(res.message || 'تمت أرشفة الفصل الدراسي والترحيل للترم الجديد مع الحفاظ على الطلاب والأرصدة والدورات!', 'success');
        refreshAll();
      }
    } catch (err: any) {
      showToast(err?.message || 'تعذر تنفيذ أرشفة الفصل الدراسي', 'error');
    } finally {
      setIsArchivingTerm(false);
    }
  };

  const handleDownloadTermArchiveJson = async (arch: any) => {
    try {
      const hasPass = Boolean(archivePassword.trim());
      const finalObj = hasPass
        ? await GoogleDriveService.encryptArchivePayload(arch, archivePassword.trim())
        : arch;
      const blob = new Blob([JSON.stringify(finalObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `term-archive-${arch.id || Date.now()}${hasPass ? '.enc' : ''}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(hasPass ? 'تم تنزيل أرشيف الفصل مشفراً بـ AES-256 🔐' : 'تم تنزيل ملف أرشيف الفصل الدراسي بنجاح', 'success');
    } catch (err: any) {
      showToast(err?.message || 'تعذر تجهيز ملف الأرشيف', 'error');
    }
  };

  const handleUploadTermArchiveToDrive = async (arch: any) => {
    if (!isOwnerSuperAdmin) {
      showToast('الرفع إلى Google Drive المركزي متاح لحساب المالك الرئيسي فقط — يمكنك تنزيل الأرشيف محلياً بصيغة JSON.', 'info');
      return;
    }
    setUploadingArchiveId(arch.id);
    try {
      const res = await GoogleDriveService.uploadTermArchive(arch, archivePassword.trim() || undefined);
      showToast(
        res.encrypted
          ? `تم رفع الأرشيف المشفر إلى Google Drive (${res.fileName}) 🔐☁️`
          : `تم رفع الأرشيف إلى Google Drive (${res.fileName}) ☁️`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'تعذر رفع الأرشيف إلى Google Drive', 'error');
    } finally {
      setUploadingArchiveId(null);
    }
  };

  const [resetOptions, setResetOptions] = useState({
    trainees: false,
    payments: false,
    expenses: false,
    trainers: false,
    courses: false,
    attendance: false,
    exams: false,
    auditLogs: false,
    screenshotsArchive: false,
    treasuryNet: false,
    fullReset: false
  });
  const [isResetting, setIsResetting] = useState(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [isFullResetTarget, setIsFullResetTarget] = useState(false);

  const handleOpenResetModal = (isFull = false) => {
    if (!isManager) {
      showToast('عذراً، عملية تصفير البيانات مقتصرة حصرياً على صلاحيات المدير العام لضمان أمان النظام.', 'error');
      return;
    }
    if (!isFull && !Object.values(resetOptions).some(Boolean)) {
      showToast('الرجاء تحديد قسم واحد على الأقل من القائمة لتصفيره', 'error');
      return;
    }
    setIsFullResetTarget(isFull || resetOptions.fullReset);
    setShowResetConfirmModal(true);
  };

  const handleExecuteResetConfirmed = async () => {
    if (!isManager) {
      showToast('غير مصرح لك بتنفيذ هذا الإجراء.', 'error');
      return;
    }

    const optionsToUse = isFullResetTarget ? {
      trainees: true,
      payments: true,
      expenses: true,
      trainers: true,
      courses: true,
      attendance: true,
      exams: true,
      auditLogs: true,
      screenshotsArchive: true,
      treasuryNet: true,
      fullReset: true
    } : resetOptions;

    setIsResetting(true);
    try {
      await api.resetSystem(optionsToUse, {
        userId: user?.id,
        userRole: user?.role,
        userName: user?.fullName
      });
      showToast('تم تصفير وإعادة تعيين البيانات المحددة بنجاح تام! 🔄', 'success');
      setShowResetConfirmModal(false);
      refreshAll();
      // Reload application state
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (err: any) {
      showToast(err.message || 'فشل عملية التصفير', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  const handleSelectAllReset = (selectAll: boolean) => {
    setResetOptions({
      trainees: selectAll,
      payments: selectAll,
      expenses: selectAll,
      trainers: selectAll,
      courses: selectAll,
      attendance: selectAll,
      exams: selectAll,
      auditLogs: selectAll,
      screenshotsArchive: selectAll,
      treasuryNet: selectAll,
      fullReset: selectAll
    });
  };

  // Google Drive State
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [googleUser, setGoogleUser] = useState<{ email?: string; name?: string; picture?: string } | null>(null);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [driveBackups, setDriveBackups] = useState<GoogleDriveBackupFile[]>([]);
  const [isLoadingDriveList, setIsLoadingDriveList] = useState(false);

  useEffect(() => {
    loadSettings();
    checkGoogleAuth();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const res = await api.getSettings();
      if (res) setSettings(res);
      const usersRes = await api.getUsers(); // Assuming api.getUsers exists
      if (usersRes) setUsers(usersRes);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const checkGoogleAuth = async () => {
    const token = GoogleDriveService.getStoredToken();
    const gUser = GoogleDriveService.getConnectedUser();
    if (token) {
      setIsGoogleConnected(true);
      if (gUser) setGoogleUser(gUser);
      fetchDriveBackups(token);
    } else {
      setIsGoogleConnected(false);
    }
  };

  const fetchDriveBackups = async (token?: string) => {
    setIsLoadingDriveList(true);
    try {
      const files = await GoogleDriveService.listBackups(token);
      setDriveBackups(files);
    } catch (err) {
      console.warn('Could not fetch drive backups:', err);
    } finally {
      setIsLoadingDriveList(false);
    }
  };

  const handleConnectGoogle = async () => {
    if (!isOwnerSuperAdmin) {
      showToast('ربط Google Drive المركزي متاح لحساب المالك الرئيسي (Super Admin) فقط حتى لا تُخزَّن ملفات المركز على حسابات الموظفين.', 'info');
      return;
    }
    try {
      setIsSyncingDrive(true);
      const token = await GoogleDriveService.requestAccessToken(true);
      setIsGoogleConnected(true);
      const gUser = GoogleDriveService.getConnectedUser();
      if (gUser) setGoogleUser(gUser);

      const folderId = await GoogleDriveService.getOrCreateCurriculumFolder(token).catch(() => '');
      const nextSettings: SystemSettings = {
        ...settings,
        driveMasterLinked: true,
        driveMasterOwnerEmail: gUser?.email || settings.driveMasterOwnerEmail || '',
        driveMasterOwnerName: gUser?.name || user?.name || 'المالك الرئيسي',
        driveMasterLinkedAt: new Date().toISOString(),
        driveMasterFolderId: folderId || settings.driveMasterFolderId || ''
      };
      setSettings(nextSettings);
      await api.updateSettings(nextSettings).catch(() => {});
      refreshAll();
      showToast('تم ربط حساب Google Drive المركزي للمالك بنجاح! ☁️', 'success');
      fetchDriveBackups(token);
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('invalid_client') || msg.includes('Client was not found') || msg.includes('401')) {
        showToast('معرف عميل Google OAuth غير مفعل في المشروع الحالي. ننصح بالاعتماد على الحفظ التلقائي على القرص المحلي أو تنزيل ملف JSON.', 'error');
      } else {
        showToast(msg || 'فشل الاتصال بـ Google Drive', 'error');
      }
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    GoogleDriveService.disconnect();
    setIsGoogleConnected(false);
    setGoogleUser(null);
    setDriveBackups([]);
    if (isOwnerSuperAdmin) {
      const nextSettings: SystemSettings = {
        ...settings,
        driveMasterLinked: false,
        driveMasterOwnerEmail: '',
        driveMasterOwnerName: '',
        driveMasterLinkedAt: '',
        driveMasterFolderId: ''
      };
      setSettings(nextSettings);
      await api.updateSettings(nextSettings).catch(() => {});
      refreshAll();
    }
    showToast('تم إلغاء ربط حساب Google Drive المركزي', 'info');
  };

  const handleBackupToGoogleDrive = async () => {
    if (!isOwnerSuperAdmin) {
      showToast('رفع النسخ السحابية إلى Google Drive متاح لحساب المالك الرئيسي فقط — استخدم الحفظ المحلي على الجهاز.', 'info');
      return;
    }
    setIsSyncingDrive(true);
    try {
      const backupData = await api.getBackupData();
      const res = await GoogleDriveService.uploadBackup(backupData);
      showToast(`تم رفع النسخة السحابية (${res.fileName}) إلى Google Drive المالك بنجاح! ☁️🚀`, 'success');
      fetchDriveBackups();
    } catch (err: any) {
      showToast(err.message || 'فشل رفع النسخة إلى Google Drive', 'error');
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleRestoreFromGoogleDrive = async (fileId: string, fileName: string) => {
    if (!isOwnerSuperAdmin) {
      showToast('الاستعادة من Google Drive متاحة لحساب المالك الرئيسي فقط.', 'info');
      return;
    }
    setIsSyncingDrive(true);
    try {
      const data = await GoogleDriveService.downloadBackup(fileId);
      await api.restoreBackupData(data);
      showToast(`تم استعادة قاعدة البيانات بالكامل من (${fileName}) بنجاح! 🔄`, 'success');
      refreshAll();
    } catch (err: any) {
      showToast(err.message || 'فشل استعادة البيانات من Google Drive', 'error');
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.updateSettings(settings);
      showToast('تم حفظ إعدادات النظام بنجاح', 'success');
      refreshAll();
    } catch (err: any) {
      showToast(err.message || 'فشل حفظ الإعدادات', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const [isCreatingUser, setIsCreatingUser] = useState(false);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      if (isCreatingUser) {
        if (!editingUser.password) {
          showToast('كلمة المرور مطلوبة', 'error');
          return;
        }
        const res = await api.createUser(editingUser);
        if (res.success) {
          setUsers([...users, res.user]);
          setEditingUser(null);
          setIsCreatingUser(false);
          showToast('تم إنشاء المستخدم بنجاح', 'success');
        }
      } else {
        const res = await api.updateUser(editingUser.id, editingUser);
        if (res.success) {
          setUsers(users.map(u => u.id === editingUser.id ? res.user : u));
          setEditingUser(null);
          showToast('تم تحديث بيانات المستخدم بنجاح', 'success');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تحديث المستخدم', 'error');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المستخدم نهائياً؟')) return;
    try {
      const res = await api.deleteUser(id);
      if (res.success) {
        setUsers(users.filter(u => u.id !== id));
        showToast('تم حذف المستخدم بنجاح', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'فشل حذف المستخدم', 'error');
    }
  };
  
  const handleDownloadBackup = async () => {
    try {
      const backupData = await api.getBackupData();
      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Nagah_MS_Backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('تم تنزيل النسخة الاحتياطية الكاملة بنجاح! 💾', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل تحميل النسخة الاحتياطية', 'error');
    }
  };

  const handleExportMigrationPackage = () => {
    try {
      showToast('جارٍ استخراج وتصدير قاعدة بيانات المركز كاملة كملف إكسيل (.xlsx)...', 'info');
      api.exportFullDatabaseExcel();
      showToast('تم بدء تنزيل قاعدة بيانات المركز كاملة كملف إكسيل بنجاح! 📊', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل تصدير قاعدة البيانات كإكسيل', 'error');
    }
  };

  
  const handleExportDeltaSyncPackage = async () => {
    try {
      showToast('جارٍ تجميع وحزم تغييرات البيانات (Delta Sync) منذ آخر تصدير...', 'info');
      await api.exportDeltaSyncPackage();
      showToast('تم تصدير حزمة الفروقات (Delta Sync) بنجاح! 📦', 'success');
    } catch (err: any) {
      if (err.message === 'NO_CHANGES_DETECTED') {
        showToast('No Changes Detected: لا توجد تغييرات جديدة منذ آخر عملية تصدير.', 'warning');
      } else {
        showToast(err.message || 'فشل تصدير حزمة الفروقات', 'error');
      }
    }
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const textContent = event.target?.result as string;
        if (!textContent || textContent.trim().startsWith('<!DOCTYPE') || textContent.trim().startsWith('<html')) {
          throw new Error('الملف المختار ليس ملف JSON صحيح (يبدو أنه ملف HTML). يرجى التأكد من اختيار ملف النسخة الاحتياطية الصحيح.');
        }
        const json = JSON.parse(textContent);
        await api.restoreBackupData(json);
        showToast('تمت استعادة قاعدة البيانات والطلاب بالكامل بنجاح! 🔄', 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } catch (err: any) {
        showToast(err.message || 'الملف غير صالح أو تالف', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { sheetNames, sheets } = await readExcelFileSheets(file, '');

      let restoredCount = 0;
      const backupObj: any = {};

      sheetNames.forEach(sheetName => {
        const rows = sheets[sheetName] || [];
        const cleanKey = sheetName.trim().toLowerCase();
        if (cleanKey.includes('طالب') || cleanKey.includes('trainee') || cleanKey.includes('student')) {
          backupObj.trainees = rows;
          restoredCount += rows.length;
        } else if (cleanKey.includes('مدرب') || cleanKey.includes('trainer')) {
          backupObj.trainers = rows;
        } else if (cleanKey.includes('دورة') || cleanKey.includes('مادة') || cleanKey.includes('course')) {
          backupObj.courses = rows;
        } else if (cleanKey.includes('مجموعة') || cleanKey.includes('group')) {
          backupObj.groups = rows;
        } else if (cleanKey.includes('فرع') || cleanKey.includes('branch')) {
          backupObj.branches = rows;
        } else if (cleanKey.includes('مالي') || cleanKey.includes('payment') || cleanKey.includes('إيصال')) {
          backupObj.payments = rows;
        }
      });

      if (Object.keys(backupObj).length > 0) {
        await api.restoreBackupData(backupObj);
        showToast(`تمت استعادة البيانات بنجاح من ملف الإكسيل (${restoredCount} طالب وسجل)! 📊`, 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        showToast('لم يتم العثور على أوراق بيانات مطابقة في ملف الإكسيل', 'warning');
      }
    } catch (err: any) {
      showToast(err.message || 'فشل قراءة ملف الإكسيل', 'error');
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 p-3.5 sm:p-5 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-slate-100">
              الإعدادات
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
              النسخ الاحتياطي، بيانات المركز، المظاهر، الصلاحيات، والمستخدمين
            </p>
          </div>
        </div>
      </div>

      {/* Primary Navigation Tabs (Zero horizontal scroll on mobile: clean 3x2 grid; sleek wrap on laptop/desktop) */}
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 p-1.5 bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveMainTab('backup_migration')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer ${
            activeMainTab === 'backup_migration'
              ? 'bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 text-white font-black shadow-xs border border-purple-500/50'
              : 'text-slate-700 dark:text-slate-300 hover:text-purple-800 dark:hover:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-transparent font-bold'
          }`}
        >
          <Database className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
          <span className="truncate">النسخ والترحيل</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('general')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer ${
            activeMainTab === 'general'
              ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-slate-700 shadow-xs font-black'
              : 'text-slate-700 dark:text-slate-300 hover:text-purple-800 dark:hover:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-transparent font-bold'
          }`}
        >
          <Building className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-500 shrink-0" />
          <span className="truncate">بيانات المركز</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('themes')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer ${
            activeMainTab === 'themes'
              ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-slate-700 shadow-xs font-black'
              : 'text-slate-700 dark:text-slate-300 hover:text-purple-800 dark:hover:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-transparent font-bold'
          }`}
        >
          <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
          <span className="truncate">المظاهر والألوان</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('roles_permissions')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer ${
            activeMainTab === 'roles_permissions'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-slate-700 shadow-xs font-black'
              : 'text-slate-700 dark:text-slate-300 hover:text-purple-800 dark:hover:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-transparent font-bold'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 shrink-0" />
          <span className="truncate">الصلاحيات</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('users')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer ${
            activeMainTab === 'users'
              ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-slate-700 shadow-xs font-black'
              : 'text-slate-700 dark:text-slate-300 hover:text-purple-800 dark:hover:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-transparent font-bold'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
          <span className="truncate">المستخدمون</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('reset')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer ${
            activeMainTab === 'reset'
              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800/60 shadow-xs font-black'
              : 'text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-transparent font-bold'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">تصفير النظام</span>
        </button>
      </div>

      {/* TAB 1: Migration & Forensic Backup Center */}
      {activeMainTab === 'backup_migration' && (
        <div className="space-y-6">
          {/* Streamlined Clean Backup Hub */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-600/10 border border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0 shadow-sm">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-slate-100">
                    النسخ الاحتياطي وتصدير/استيراد البيانات
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    حفظ ونقل بيانات السنتر والطلاب ({traineesCount} طالب) بضغطة واحدة وبصيغ JSON و Excel
                  </p>
                </div>
              </div>

              {/* Instant Firestore Cloud Sync */}
              <button
                type="button"
                onClick={async () => {
                  showToast('جارٍ مزامنة وتوحيد البيانات مع السحابة المركزية...', 'info');
                  try {
                    const [tRes, trRes, cRes, gRes, bRes] = await Promise.all([
                      api.getTrainees().catch(() => []),
                      api.getTrainers().catch(() => []),
                      api.getCourses().catch(() => []),
                      api.getGroups().catch(() => []),
                      api.getBranches().catch(() => [])
                    ]);
                    const result = await cloudDb.syncFullCenterToCloud({
                      trainees: Array.isArray(tRes) ? tRes : [],
                      trainers: Array.isArray(trRes) ? trRes : [],
                      courses: Array.isArray(cRes) ? cRes : [],
                      groups: Array.isArray(gRes) ? gRes : [],
                      branches: Array.isArray(bRes) ? bRes : []
                    });
                    if (result.success) {
                      showToast(`تمت مزامنة (${result.syncedCount}) سجل بنجاح مع السحابة! ☁️`, 'success');
                    } else {
                      showToast('تمت المزامنة بنجاح', 'success');
                    }
                  } catch (e: any) {
                    showToast(e.message || 'فشل مزامنة السحابة', 'error');
                  }
                }}
                className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-bold rounded-2xl text-xs shadow-md transition-all cursor-pointer"
              >
                <CloudUpload className="w-4 h-4 text-amber-300" />
                <span>مزامنة سحابية فورية</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {/* SECTION 1: EXPORT (تصدير) */}
              <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                  <Download className="w-4 h-4 text-emerald-500" />
                  <span>تصدير النسخة الاحتياطية (Export)</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  حفظ نسخة من بيانات المركز والطلاب بالكامل على جهازك أو نقلها لأي منصة أخرى.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {/* Export JSON */}
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-xl shadow-md shadow-purple-900/20 transition-all active:scale-95 cursor-pointer"
                    title="تنزيل ملف JSON شامل لجميع البيانات"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>تصدير ملف JSON</span>
                  </button>

                  {/* Export Excel */}
                  <button
                    type="button"
                    onClick={handleExportMigrationPackage}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md shadow-emerald-900/20 transition-all active:scale-95 cursor-pointer"
                    title="تصدير شيت Excel منسق لجميع الطلاب والدورات والمالية"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                    <span>تصدير ملف Excel</span>
                  </button>
                </div>
              </div>

              {/* SECTION 2: IMPORT (استيراد) */}
              <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                  <Upload className="w-4 h-4 text-indigo-500" />
                  <span>استيراد واستعادة النسخة الاحتياطية (Import)</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  استرجاع بيانات الطلاب والمركز من ملف محفوظ مسبقاً بصيغة JSON أو Excel.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {/* Import JSON */}
                  <label className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer">
                    <Upload className="w-4 h-4 text-purple-400" />
                    <span>استيراد ملف JSON</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleRestoreBackup}
                      className="hidden"
                    />
                  </label>

                  {/* Import Excel */}
                  <label className="flex items-center justify-center gap-2 px-4 py-3 bg-teal-700 hover:bg-teal-600 text-white font-black text-xs rounded-xl shadow-md shadow-teal-900/20 transition-all active:scale-95 cursor-pointer">
                    <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                    <span>استيراد ملف Excel</span>
                    <input
                      type="file"
                      accept=".xlsx, .xls"
                      onChange={handleRestoreExcel}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* SECTION 3: Persistent Laptop Storage & Renewal */}
            <div className="mt-6 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                  <HardDrive className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>التخزين المحلي على اللاب وتجديده</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {laptopStatus?.diskBridgeConnected
                      ? `خدمة الهارد المباشرة نشطة: ${laptopStatus.diskBridgeDir || 'C:\\Nagah_Local_Storage'}`
                      : laptopStatus?.folderName
                      ? `المجلد المربوط: ${laptopStatus.folderName}`
                      : 'تخزين المتصفح الدائم (OPFS + IndexedDB)'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {laptopStatus?.diskBridgeConnected
                      ? 'يكتب على الهارد أوتوماتيك بدون المتصفح ✓'
                      : laptopStatus?.hasHandle
                      ? laptopStatus.hasPermission
                        ? 'الإذن نشط'
                        : 'يحتاج إعادة تفعيل الإذن عند الحفظ'
                      : 'لم يتم تحديد مجلد بعد'}
                  </span>
                  {laptopStatus?.lastSavedAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>آخر حفظ: {new Date(laptopStatus.lastSavedAt).toLocaleString('ar-EG')}</span>
                    </>
                  )}
                  {typeof laptopStatus?.estimatedBytes === 'number' && laptopStatus.estimatedBytes > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        المساحة المستخدمة: {(laptopStatus.estimatedBytes / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                يتم حفظ الجلسات والدرجات والحضور محلياً على جهازك دون استهلاك كوتا السحابة. اختر مجلداً على اللاب لحفظ النسخ مباشرة، وعند امتلاء المساحة اضغط «أرشفة وتجديد التخزين» لحفظ أرشيف مؤرخ وتنظيف الكاش القديم.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={() => {
                    const file = downloadWindowsDiskBridgeInstaller();
                    showToast(`تم تنزيل (${file}) — شغّله مرة واحدة على اللاب أو أجهزة المعمل للحفظ الدائم في C:\\Nagah_Local_Storage`, 'success');
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HardDrive className="w-4 h-4" />
                  <span>{laptopStatus?.diskBridgeConnected ? 'تحديث أداة الهارد (C:\\Nagah_Local_Storage)' : 'تثبيت الحفظ التلقائي على الهارد (.bat)'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleSelectLocalFolder}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>{laptopStatus?.folderName || 'تحديد مجلد'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleSaveNowToLaptop}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ محلي</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleRestoreFromLaptop}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                    confirmRestoreLaptop
                      ? 'bg-amber-600 hover:bg-amber-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>{confirmRestoreLaptop ? 'تأكيد الاستعادة' : 'استعادة محلية'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleRenewLaptopStorage}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isLaptopBusy ? 'animate-spin' : ''}`} />
                  <span>أرشفة التخزين</span>
                </button>
              </div>
            </div>

            {/* SECTION 4: Term Rollover / Archive Wizard */}
            <div className="mt-6 bg-slate-50/70 dark:bg-slate-800/40 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-black text-sm">
                  <FileArchive className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>أرشفة الفصل الدراسي والترحيل للترم الثاني</span>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-500/30">
                  يحفظ الطلاب والأرصدة المالية والدورات والمجموعات دون مساس
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      مسمى الأرشيف (الفصل المنتهي):
                    </label>
                    <input
                      type="text"
                      value={archiveTermTitle}
                      onChange={(e) => setArchiveTermTitle(e.target.value)}
                      placeholder="مثال: الترم الأول 2026/2027"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={archiveSections.attendance}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, attendance: e.target.checked }))}
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                      <span>أرشفة وإخفاء حضور الترم الأول</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={archiveSections.homeworks}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, homeworks: e.target.checked }))}
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                      <span>أرشفة وإخفاء تسليمات الواجبات</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={archiveSections.clearExamResults}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, clearExamResults: e.target.checked }))}
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                      <span>تصفير نتائج الطلاب (مع بقاء الاختبارات للدورات)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-rose-600 dark:text-rose-400">
                      <input
                        type="checkbox"
                        checked={archiveSections.clearExams}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, clearExams: e.target.checked }))}
                        className="w-4 h-4 accent-rose-500 rounded"
                      />
                      <span>حذف بنك الاختبارات أيضاً (اختياري)</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      كلمة مرور تشفير الأرشيف (AES-256 — اختياري لحماية الملف عند التنزيل أو الرفع لـ Drive):
                    </label>
                    <input
                      type="password"
                      value={archivePassword}
                      onChange={(e) => setArchivePassword(e.target.value)}
                      placeholder="اتركه فارغاً بدون تشفير أو أدخل كلمة سر"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {!showArchiveConfirm ? (
                    <button
                      type="button"
                      disabled={!archiveSections.clearExams && !archiveSections.clearExamResults && !archiveSections.attendance && !archiveSections.homeworks}
                      onClick={() => setShowArchiveConfirm(true)}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
                    >
                      ترحيل وأرشفة الفصل الدراسي للبدء بترم جديد
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 space-y-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-amber-200">
                        تأكيد نقل سجلات الترم الأول إلى أرشيف «{archiveTermTitle}» مع الإبقاء على الطلاب والأرصدة {!archiveSections.clearExams ? 'وبنك الاختبارات للدورات' : ''}؟
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isArchivingTerm}
                          onClick={handleExecuteTermArchive}
                          className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-xs cursor-pointer disabled:opacity-60"
                        >
                          {isArchivingTerm ? 'جاري الأرشفة...' : 'نعم، تأكيد الأرشفة'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowArchiveConfirm(false)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Saved Term Archives List */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2">
                  <div className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span>الأرشيفات المحفوظة ({termArchives.length})</span>
                  </div>
                  {termArchives.length === 0 ? (
                    <p className="text-[11px] text-slate-500 py-4 text-center">لا توجد فصول دراسية مؤرشفة بعد.</p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {termArchives.map((arch) => (
                        <div key={arch.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">{arch.termTitle}</p>
                            <p className="text-[10px] text-slate-500 tabular-nums">
                              {new Date(arch.archivedAt).toLocaleDateString('ar-EG')} · نتائج: {arch.counts?.examResultsCount ?? arch.counts?.examsCount ?? 0} · حضور: {arch.counts?.attendanceCount ?? arch.counts?.attendance ?? 0} · واجبات: {arch.counts?.homeworksCount ?? arch.counts?.homeworkSubmissions ?? 0}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUploadTermArchiveToDrive(arch)}
                              disabled={uploadingArchiveId === arch.id}
                              title="رفع الأرشيف مباشرة إلى Google Drive"
                              className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              <CloudUpload className="w-3 h-3" />
                              <span>{uploadingArchiveId === arch.id ? '...' : 'Drive'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadTermArchiveJson(arch)}
                              title={archivePassword.trim() ? 'تنزيل أرشيف مشفر AES-256' : 'تنزيل ملف الأرشيف JSON'}
                              className="px-2 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>{archivePassword.trim() ? 'مشفر' : 'JSON'}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 5: Central Owner-Only Google Drive Storage */}
            <div className="mt-6 bg-slate-50/70 dark:bg-slate-800/40 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-black text-sm">
                  <Cloud className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>التخزين السحابي المركزي على Google Drive (حساب المالك فقط)</span>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                  settings.driveMasterLinked
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}>
                  {settings.driveMasterLinked
                    ? `مرتبط بحساب المالك (${settings.driveMasterOwnerEmail || settings.driveMasterOwnerName || 'حساب المالك'})`
                    : 'غير مربوط بعد — يديره المالك الرئيسي فقط'}
                </span>
              </div>

              {isOwnerSuperAdmin ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    يربط هذا القسم <strong>حساب Google Drive الخاص بالمالك الرئيسي فقط</strong> لحفظ النسخ الكاملة وأرشيف الفصول بدون طلب ربط أو إزعاج من حسابات الموظفين أو المدربين.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isSyncingDrive}
                      onClick={handleConnectGoogle}
                      className={`flex items-center gap-2 px-4 py-2 disabled:opacity-60 font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer ${
                        isGoogleConnected
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : settings.driveMasterLinked
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      }`}
                    >
                      <Link className="w-3.5 h-3.5" />
                      <span>
                        {isGoogleConnected
                          ? 'مربوط ونشط ✓ (تحديث الربط)'
                          : settings.driveMasterLinked
                          ? `مربوط (${settings.driveMasterOwnerEmail || 'المالك'}) — تجديد الجلسة`
                          : 'ربط حساب المالك بـ Google Drive ☁️'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isSyncingDrive}
                      onClick={handleBackupToGoogleDrive}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      <span>{isSyncingDrive ? 'جارٍ الرفع...' : 'رفع نسخة احتياطية الآن'}</span>
                    </button>

                    {(settings.driveMasterLinked || isGoogleConnected) && (
                      <button
                        type="button"
                        onClick={handleDisconnectGoogle}
                        className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>إلغاء الربط</span>
                      </button>
                    )}
                  </div>

                  {isGoogleConnected && driveBackups.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1.5">
                      <div className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                        آخر النسخ على Drive المالك ({driveBackups.length}):
                      </div>
                      <div className="max-h-36 overflow-y-auto space-y-1">
                        {driveBackups.slice(0, 5).map((bf) => (
                          <div key={bf.id} className="flex items-center justify-between gap-2 text-[11px] p-1.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                            <span className="truncate font-mono text-slate-800 dark:text-slate-200">{bf.name}</span>
                            <button
                              type="button"
                              onClick={() => handleRestoreFromGoogleDrive(bf.id, bf.name)}
                              className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] shrink-0 cursor-pointer"
                            >
                              استعادة
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {isLoadingDriveList && (
                    <p className="text-[11px] text-slate-500">جارٍ التحقق من النسخ المحفوظة على Google Drive...</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  حساب Google Drive السحابي مُخصص لصاحب المنصة فقط حتى لا يتم التخزين على حسابات الموظفين. بيانات حصصك وعملك اليومي تُحفظ تلقائياً على جهاز المركز (Local Disk &amp; Vault) ويمكنك تنزيل نسخة JSON أو Excel في أي وقت.
                </p>
              )}
            </div>

            {/* Quick Note */}
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                البيانات محفوظة محلياً بأمان، والمزامنة السحابية مقتصرة على النقاط والطلاب الجدد والمدفوعات فقط
              </span>
              <span className="font-mono tabular-nums text-purple-600 dark:text-purple-400 font-bold">
                إجمالي الطلاب المسجلين: {traineesCount} طالب
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: General Center Settings */}
      {activeMainTab === 'general' && (
        <div className="space-y-4">
          {/* AI Assistants & Bot Hub Compact Card */}
          <div className="bg-white dark:bg-slate-900 border border-purple-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-900/30 border border-purple-300 dark:border-purple-500/40 flex items-center justify-center text-purple-700 dark:text-purple-300 shrink-0 shadow-sm">
                <Sparkles className="w-4 h-4 animate-pulse text-amber-500" />
              </div>
              <div>
                <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">أدوات الذكاء الاصطناعي والمساعد الذكي</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">إدارة المساعدين الأذكياء، تسجيل المحاضرات وبوتات التواصل الاجتماعي</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openAiModal('manager')}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-md shadow-purple-900/20 transition-all active:scale-95 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>فتح مركز الذكاء الاصطناعي 🪄</span>
            </button>
          </div>

          {/* Parent Portal Mobile App & Link Card */}
          <div className="space-y-1">
            <div
              onClick={() => setActiveAccordion(activeAccordion === 'parent_portal' ? null : 'parent_portal')}
              className={`flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-purple-50/50 dark:hover:bg-slate-800/80 transition-all shadow-sm select-none ${activeAccordion === 'parent_portal' ? 'border-purple-400 dark:border-purple-500/50 rounded-b-none' : ''}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeAccordion === 'parent_portal' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40 shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <Link className="w-5 h-5" />
                </div>
                <div className="text-right">
                  <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">روابط وتطبيقات بوابات الطلاب وأولياء الأمور</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">مشاركة ونسخ الروابط المباشرة لبوابات أولياء الأمور والطلاب وتحديث الحالات</p>
                </div>
              </div>
              <div>
                {activeAccordion === 'parent_portal' ? <ChevronUp className="w-5 h-5 text-purple-600 dark:text-purple-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </div>
            </div>

            {activeAccordion === 'parent_portal' && (
              <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-indigo-500/40 rounded-b-2xl p-5 shadow-sm space-y-4">
                {/* 1. Student Portal Card */}
                <div className="pb-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span className="text-xl">🎓</span>
                      رابط وتطبيق بوابة المتدرب والطالب (Mobile Web App)
                    </h3>
                    <span className="text-[11px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-500/30 font-bold">
                      مخصص للطلاب والمتدربين
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    شارك هذا الرابط مع الطلاب والمتدربين للوصول المباشر للواجبات الإلكترونية، تسليم المهمات، الكارنيه الرقمي، ونقاط التفوق دون الحاجة لحساب مسؤول.
                  </p>

                  <div className="flex flex-col md:flex-row items-center gap-3">
                    <input
                      type="text"
                      readOnly
                      value={getPublicStudentPortalUrl()}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-amber-800 dark:text-amber-300 font-mono select-all text-right"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const url = getPublicStudentPortalUrl();
                          navigator.clipboard.writeText(url);
                          showToast('تم نسخ رابط بوابة الطالب بنجاح! 📋', 'success');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <span>نسخ الرابط 📋</span>
                      </button>
                      <a
                        href="/?view=student_portal"
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                      >
                        <span>فتح البوابة ↗</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* 2. Parent Portal Card */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span className="text-xl">👨‍👩‍👧‍👦</span>
                      رابط وتطبيق بوابة ولي الأمر (Mobile Web App)
                    </h3>
                    <span className="text-[11px] bg-purple-100 dark:bg-indigo-500/20 text-purple-800 dark:text-indigo-300 px-3 py-1 rounded-full border border-purple-200 dark:border-indigo-500/30 font-bold">
                      مخصص لأولياء الأمور
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    يمكنك مشاركة هذا الرابط مع أولياء الأمور عبر الواتساب أو طباعته كرمز استجابة سريع (QR Code) لمتابعة حضور وغياب جميع الأبناء والتنقل بينهم بنقرة واحدة.
                  </p>

                  <div className="flex flex-col md:flex-row items-center gap-3">
                    <input
                      type="text"
                      readOnly
                      value={getPublicParentPortalUrl()}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-purple-800 dark:text-indigo-300 font-mono select-all text-right"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const url = getPublicParentPortalUrl();
                          navigator.clipboard.writeText(url);
                          showToast('تم نسخ رابط بوابة ولي الأمر بنجاح! 📋', 'success');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <span>نسخ الرابط 📋</span>
                      </button>
                      <a
                        href="/?view=parent_portal"
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                      >
                        <span>فتح البوابة ↗</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Main Center Settings Form */}
          <form onSubmit={handleSave} className="space-y-4">
            {/* Center Info Card */}
            <div className="space-y-1">
              <div
                onClick={() => setActiveAccordion(activeAccordion === 'center_info' ? null : 'center_info')}
                className={`flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-purple-50/50 dark:hover:bg-slate-800/80 transition-all shadow-sm select-none ${activeAccordion === 'center_info' ? 'border-purple-400 dark:border-amber-500/50 rounded-b-none' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeAccordion === 'center_info' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40 shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                    <Building className="w-5 h-5" />
                  </div>
                  <div className="text-right">
                    <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">البيانات الرسمية للمركز وأكواد المراحل الدراسية</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">اسم المركز، الهواتف، العناوين، وبادئات أكواد الطلاب والصفوف</p>
                  </div>
                </div>
                <div>
                  {activeAccordion === 'center_info' ? <ChevronUp className="w-5 h-5 text-purple-600 dark:text-purple-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                </div>
              </div>

              {activeAccordion === 'center_info' && (
                <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-800 rounded-b-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <Building className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    البيانات الرسمية للمركز (تظهر على الشهادات والإيصالات)
                  </h3>

                  {/* Unified Logo & Brand Studio */}
                  <div className="p-4 bg-gradient-to-br from-amber-500/10 via-purple-500/5 to-slate-50 dark:from-amber-950/20 dark:via-purple-950/20 dark:to-slate-900/90 border-2 border-dashed border-amber-400/60 dark:border-amber-500/40 rounded-2xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white dark:bg-slate-950 border-2 border-amber-500/60 p-2 shadow-lg shrink-0 flex items-center justify-center overflow-hidden ring-4 ring-amber-400/20">
                          <img
                            src={settings.logoUrl || '/logo.svg'}
                            alt="شعار المركز"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).setAttribute('src', '/logo.svg');
                            }}
                          />
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <ImageIcon className="w-4 h-4 text-amber-500" />
                            <span>الشعار واللوجو العام المعتمد للمركز (Unified Brand Logo)</span>
                          </h4>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 max-w-lg leading-relaxed">
                            هذا الشعار هو اللوجو الرسمي الموحد لجميع شاشات النظام، شاشة تسجيل الدخول، ترويسة البرنامج، شهادات التقدير، كروت التهنئة، وأيقونة سطح المكتب والتثبيت السحابي على Cloud وPWA.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                          <Upload className="w-4 h-4" />
                          <span>رفع لوجو جديد (PNG/SVG)</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>

                        {settings.logoUrl && settings.logoUrl !== '/logo.svg' && (
                          <button
                            type="button"
                            onClick={handleResetLogo}
                            className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all flex items-center gap-1 cursor-pointer"
                            title="استعادة الشعار الافتراضي"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>استعادة الافتراضي</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم المركز *</label>
                      <input
                        type="text"
                        required
                        value={settings.centerName || ''}
                        onChange={(e) => setSettings({ ...settings, centerName: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم الهاتف الرسمي</label>
                      <input
                        type="text"
                        value={settings.phone || ''}
                        onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <span>📱 رقم فودافون كاش (تحويل المحفظة)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="01001500686"
                        value={settings.vodafoneCash || ''}
                        onChange={(e) => setSettings({ ...settings, vodafoneCash: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-emerald-300 dark:border-emerald-500/40 rounded-xl px-3 py-2 text-emerald-800 dark:text-emerald-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-purple-700 dark:text-indigo-300 flex items-center gap-1">
                        <span>⚡ عنوان انستا باي InstaPay</span>
                      </label>
                      <input
                        type="text"
                        placeholder="m_bkeet@instapay"
                        value={settings.instapay || ''}
                        onChange={(e) => setSettings({ ...settings, instapay: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-indigo-500/40 rounded-xl px-3 py-2 text-purple-800 dark:text-indigo-300 font-mono font-bold focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">البريد الإلكتروني</label>
                      <input
                        type="email"
                        value={settings.email || ''}
                        onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم الضريبي / السجل التجاري</label>
                      <input
                        type="text"
                        value={settings.taxNumber || ''}
                        onChange={(e) => setSettings({ ...settings, taxNumber: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                     <div>
                      <label className="block text-amber-600 dark:text-amber-400 font-bold mb-1 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>الرقم السري لدخول لوحة تحكم الإدارة والمنصة 🔐</span>
                      </label>
                      <input
                        type="text"
                        placeholder="2026"
                        value={settings.adminPasscode || ''}
                        onChange={(e) => {
                          const val = normalizeSecretDigits(e.target.value);
                          setSettings({ ...settings, adminPasscode: val });
                          localStorage.setItem('nagah_admin_passcode', val);
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 text-amber-800 dark:text-amber-300 font-mono font-bold focus:border-amber-500 focus:outline-none"
                      />
                    </div>

                     <div>
                      <label className="block text-indigo-600 dark:text-indigo-400 font-bold mb-1 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>الرقم السري لدخول بوابة المدرب (مستقل) 👨‍🏫🔐</span>
                      </label>
                      <input
                        type="text"
                        placeholder="1234"
                        value={settings.trainerPasscode || ''}
                        onChange={(e) => {
                          const val = normalizeSecretDigits(e.target.value);
                          setSettings({ ...settings, trainerPasscode: val });
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-indigo-300 dark:border-indigo-500/40 rounded-xl px-3 py-2 text-indigo-800 dark:text-indigo-300 font-mono font-bold focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sky-600 dark:text-sky-400 font-bold mb-1 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>الرمز السري لفتح معمل النجاح (من البوابة السرية) 💻🔐</span>
                      </label>
                      <input
                        type="text"
                        placeholder="7777"
                        value={settings.labPasscode || ''}
                        onChange={(e) => {
                          const val = normalizeSecretDigits(e.target.value);
                          setSettings({ ...settings, labPasscode: val });
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-sky-300 dark:border-sky-500/40 rounded-xl px-3 py-2 text-sky-800 dark:text-sky-300 font-mono font-bold focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 col-span-1 md:col-span-2">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-xs">
                          نقرات شعار الرئيسية السرية
                        </label>
                        <input
                          type="number"
                          min={3}
                          max={15}
                          placeholder="5"
                          value={settings.homeSecretTapCount ?? 5}
                          onChange={(e) => setSettings({ ...settings, homeSecretTapCount: Number(e.target.value) || 5 })}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold focus:border-purple-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-xs">
                          نقرات شعار المعمل للتثبيت (/lab)
                        </label>
                        <input
                          type="number"
                          min={3}
                          max={15}
                          placeholder="5"
                          value={settings.labSetupTapCount ?? 5}
                          onChange={(e) => setSettings({ ...settings, labSetupTapCount: Number(e.target.value) || 5 })}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold focus:border-purple-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-xs">
                          نقرات الشعار لتنزيل تطبيقات الويندوز
                        </label>
                        <input
                          type="number"
                          min={3}
                          max={15}
                          placeholder="5"
                          value={settings.desktopDownloadTapCount ?? 5}
                          onChange={(e) => setSettings({ ...settings, desktopDownloadTapCount: Number(e.target.value) || 5 })}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold focus:border-purple-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Dedicated Links & Domains Management Section (inside existing Settings tab — no extra tabs) */}
                    <div className="col-span-1 md:col-span-2 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 p-4 rounded-2xl space-y-3.5 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-indigo-600/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <Globe className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                              إدارة الروابط والنطاقات (تبديل الدومينات وفتح/قفل Vercel)
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              بدّل بين النطاقات أو أضف دومين ثالث أو أغلق/افتح Vercel — وبمجرد التبديل تتحدث كل الروابط القديمة والجديدة (التحقق، الاستعلامات، البوابات، وواتساب) أوتوماتيكياً.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleSaveLinksAndDomains}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>حفظ وتحديث كل الروابط</span>
                        </button>
                      </div>

                      {/* Multi-Domain Switcher & Open/Close Controls */}
                      <div className="space-y-2">
                        {cloudDomains.map((domain) => {
                          const isActive = domain.id === activeCloudDomainId && domain.enabled;
                          const isCustom = domain.id !== 'cloudflare' && domain.id !== 'vercel';
                          return (
                            <div
                              key={domain.id}
                              className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center gap-2.5 ${
                                isActive
                                  ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                                  : domain.enabled
                                    ? 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                                    : 'bg-slate-100/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-75'
                              }`}
                            >
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-black text-slate-900 dark:text-white">
                                    {domain.label}
                                  </span>
                                  {isActive ? (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black">
                                      الرئيسي النشط الآن ✓
                                    </span>
                                  ) : domain.enabled ? (
                                    <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                                      مفتوح (احتياطي)
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                                      مغلق حالياً
                                    </span>
                                  )}
                                </div>
                                <input
                                  type="url"
                                  dir="ltr"
                                  value={domain.url}
                                  onChange={(e) => handleUpdateDomainUrl(domain.id, e.target.value)}
                                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-slate-100 font-mono text-xs font-bold focus:border-indigo-500 focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                {!isActive && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectActiveDomain(domain.id)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer transition-colors"
                                  >
                                    تفعيل كرئيسي
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleToggleCloudDomain(domain.id)}
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors border ${
                                    domain.enabled
                                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
                                  }`}
                                >
                                  {domain.enabled ? 'إغلاق' : 'فتح وتفعيل'}
                                </button>
                                {isCustom && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCustomDomain(domain.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 dark:bg-slate-800 dark:text-slate-300 text-[11px] font-bold cursor-pointer"
                                  >
                                    حذف
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* Add a 3rd / custom domain */}
                        <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/60 border border-dashed border-indigo-300 dark:border-indigo-700 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            placeholder="اسم الدومين (مثلاً: دومين خاص)"
                            value={newDomainLabel}
                            onChange={(e) => setNewDomainLabel(e.target.value)}
                            className="sm:w-44 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:border-indigo-500 focus:outline-none"
                          />
                          <input
                            type="url"
                            dir="ltr"
                            placeholder="https://nagah.example.com"
                            value={newDomainUrl}
                            onChange={(e) => setNewDomainUrl(e.target.value)}
                            className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 font-bold focus:border-indigo-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomDomain}
                            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer shrink-0"
                          >
                            + إضافة وتفعيل دومين
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-indigo-200/70 dark:border-indigo-800/50">
                        <div className="space-y-1">
                          <label className="block text-slate-700 dark:text-slate-200 font-bold text-xs">
                            🖥️ رابط المعمل الداخلي (الوضع المحلي)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="url"
                              dir="ltr"
                              placeholder="http://192.168.1.10:3000"
                              value={linkLanUrl}
                              onChange={(e) => setLinkLanUrl(e.target.value)}
                              className="flex-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs font-bold focus:border-emerald-500 focus:outline-none"
                            />
                            {settings.primaryCenterIp && (
                              <button
                                type="button"
                                onClick={() => setLinkLanUrl(`http://${settings.primaryCenterIp}:3000`)}
                                className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold shrink-0 cursor-pointer"
                                title="نسخ من عنوان IP الأساسي"
                              >
                                من IP
                              </button>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            مخصص لأجهزة الطلاب داخل المعمل فقط ولا يظهر في روابط المشاركة الخارجية.
                          </p>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-slate-700 dark:text-slate-200 font-bold text-xs">
                            🔗 رابط السيرفر الخلفي للبيانات (اختياري)
                          </label>
                          <input
                            type="url"
                            dir="ltr"
                            placeholder="يُترك فارغاً عند ربط Cloudflare Worker مباشرة"
                            value={linkApiUrl}
                            onChange={(e) => setLinkApiUrl(e.target.value)}
                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs font-bold focus:border-indigo-500 focus:outline-none"
                          />
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            يُستخدم فقط إذا كان الخادم الخلفي على رابط منفصل عن رابط الواجهة.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-1 md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-2">
                      <label className="block text-slate-800 dark:text-slate-100 font-bold text-xs">
                        🌐 عنوان IP الأساسي لشبكة السنتر (Primary Center IP للوضع المحلي)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          placeholder="192.168.1.10"
                          value={settings.primaryCenterIp || ''}
                          onChange={(e) => setSettings({ ...settings, primaryCenterIp: e.target.value.trim() })}
                          className="flex-1 min-w-[180px] bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await api.savePrimaryCenterIp({ useCurrent: true });
                              if (res?.primaryCenterIp) {
                                setSettings((prev) => ({ ...prev, primaryCenterIp: res.primaryCenterIp }));
                                setLinkLanUrl(`http://${res.primaryCenterIp}:3000`);
                                savePlatformLinkSettings({
                                  lanBaseUrl: `http://${res.primaryCenterIp}:3000`,
                                  localBaseUrl: `http://${res.primaryCenterIp}:3000`
                                });
                                showToast(`تم تثبيت الآي بي الأساسي للسنتر: ${res.primaryCenterIp}`, 'success');
                              }
                            } catch {
                              showToast('تعذر التقاط الآي بي الحالي تلقائياً', 'error');
                            }
                          }}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
                        >
                          تعيين الآي بي الحالي تلقائياً
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        داخل شبكة السنتر (الوضع المحلي) يتم تشغيل الحصص والمزامنة المجمعة تلقائياً بصفر استهلاك للسحابة؛ وخارج السنتر يعمل وضع السحابة تلقائياً.
                      </p>
                    </div>

                    <div className="col-span-1 md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-4">
                      <div>
                        <label className="block text-slate-800 dark:text-slate-100 font-bold mb-1 flex items-center gap-2">
                          <span>🌐 السماح بالتسجيل الإلكتروني الخارجي للطلاب</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            settings.allowOnlineRegistration !== false ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                          }`}>
                            {settings.allowOnlineRegistration !== false ? 'مفتوح 🟢' : 'مغلق (اكتمل العدد) 🔴'}
                          </span>
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          عند التفعيل، يستقبل رابط التسجيل الخارجي الطلاب الجدد تلقائياً. عند التعطيل (إغلاق التسجيل)، يتم رفض التسجيلات الجديدة وتوجيههم لرسالة اعتذار وتواصل واتساب الإدارة.
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.allowOnlineRegistration !== false}
                          onChange={(e) => setSettings({ ...settings, allowOnlineRegistration: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    <div className="col-span-1 md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-4">
                      <div>
                        <label className="block text-slate-800 dark:text-slate-100 font-bold mb-1 flex items-center gap-2">
                          <span>💳 تفعيل إشعار المصروفات غير المسددة للطلاب وأولياء الأمور</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            settings.paymentReminderEnabled === true ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                          }`}>
                            {settings.paymentReminderEnabled === true ? 'مفعّل' : 'مغلق افتراضياً'}
                          </span>
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          عند التفعيل فقط، يظهر تنبيه لطيف للمتدرب وولي الأمر عند وجود مصروفات متبقية غير مسددة (يفضّل إبقاءه مغلقاً أثناء استكمال تسجيل الإيصالات).
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.paymentReminderEnabled === true}
                          onChange={(e) => setSettings({ ...settings, paymentReminderEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-amber-500"></div>
                      </label>
                    </div>

                    <div className="col-span-1 md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-4">
                      <div>
                        <label className="block text-slate-800 dark:text-slate-100 font-bold mb-1 flex items-center gap-2">
                          <span>🎓 السماح للمدرب بفتح بوابة المتدرب من المعمل</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            settings.allowTrainerStudentPortalInLab === true ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                          }`}>
                            {settings.allowTrainerStudentPortalInLab === true ? 'مفعّل' : 'مغلق افتراضياً'}
                          </span>
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          عند التفعيل فقط، يظهر في شاشة المعمل خيار للمدرب لاختيار حسابه وإدخال كلمة السر لفتح بوابة المتدرب معزولة بدون أي وصول للإدارة، مع زر العودة للمعمل.
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.allowTrainerStudentPortalInLab === true}
                          onChange={(e) => setSettings({ ...settings, allowTrainerStudentPortalInLab: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">العنوان الرئيسي للمقر</label>
                      <input
                        type="text"
                        value={settings.address || ''}
                        onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-purple-700 dark:text-indigo-300 flex items-center gap-1">
                        <span>📅 العام الدراسي الحالي</span>
                      </label>
                      <input
                        type="text"
                        placeholder="2026/2027"
                        value={settings.academicYear || ''}
                        onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-slate-700 rounded-xl px-3 py-2 text-purple-900 dark:text-indigo-300 font-mono font-bold focus:border-purple-500 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                        العام الدراسي الفعّال حالياً في كشوفات وسجلات الطلاب والتصعيد
                      </span>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-purple-700 dark:text-purple-300 flex items-center gap-1">
                        <span>بادئة الكود الافتراضية (Fallback Prefix)</span>
                        <span className="text-[9px] bg-purple-50 dark:bg-slate-850 px-1.5 py-0.5 rounded text-purple-700 dark:text-slate-400 font-normal font-mono uppercase border border-purple-200 dark:border-transparent">English Capital</span>
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        required
                        placeholder="A"
                        value={settings.traineeCodePrefix || 'A'}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
                          setSettings({ ...settings, traineeCodePrefix: val });
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-slate-700 rounded-xl px-3 py-2 text-purple-800 dark:text-amber-400 font-mono font-bold uppercase focus:border-purple-500 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                        الحرف الافتراضي عند عدم تطابق الصف (مثال: A001)
                      </span>
                    </div>
                  </div>

                  {/* Grade Code Prefix Mappings */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                          <span>أحرف أكواد المراحل والصفوف الدراسية (Grade Prefix Rules):</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          كل صف دراسي يبدأ بحرف تسلسلي محدد يتبعه رقم الطالب (مثل A001 لرابع، B001 لخامس، C001 لسادس، D001 لأول إعدادي)
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {[
                        { name: 'الصف الرابع', code: 'A', sub: 'ICT4 / 4' },
                        { name: 'الصف الخامس', code: 'B', sub: 'ICT5 / 5' },
                        { name: 'الصف السادس', code: 'C', sub: 'ICT6 / 6' },
                        { name: 'الصف الأول الإعدادي', code: 'D', sub: 'ICT-P1 / إعدادي 1' },
                        { name: 'الصف الثاني الإعدادي', code: 'E', sub: 'ICT-P2 / إعدادي 2' },
                        { name: 'الصف الثالث الإعدادي', code: 'F', sub: 'ICT-P3 / إعدادي 3' },
                        { name: 'الصف الأول الثانوي', code: 'G', sub: 'ICT-S1 / ثانوي 1' },
                        { name: 'الصف الثاني الثانوي', code: 'H', sub: 'ICT-S2 / ثانوي 2' },
                        { name: 'الصف الثالث الثانوي', code: 'I', sub: 'ICT-S3 / ثانوي 3' }
                      ].map((g) => {
                        const currentVal = (settings.gradePrefixes && settings.gradePrefixes[g.name]) || g.code;
                        return (
                          <div key={g.name} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700/80">
                            <div>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">{g.name}</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{g.sub}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400">الحرف:</span>
                              <input
                                type="text"
                                maxLength={2}
                                value={currentVal}
                                onChange={(e) => {
                                  const val = e.target.value.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '').toUpperCase();
                                  const subKey = g.sub ? g.sub.split('/')[0]?.trim() : '';
                                  setSettings({
                                    ...settings,
                                    gradePrefixes: {
                                      ...(settings.gradePrefixes || {}),
                                      [g.name]: val,
                                      ...(subKey ? { [subKey]: val } : {})
                                    }
                                  });
                                }}
                                className="w-12 bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-500/50 rounded-lg px-2 py-1 text-center text-purple-800 dark:text-purple-300 font-mono font-bold text-xs uppercase focus:border-purple-500 focus:outline-none shadow-sm"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Gamification Settings */}
            <div className="space-y-1">
              <div
                onClick={() => setActiveAccordion(activeAccordion === 'gamification' ? null : 'gamification')}
                className={`flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-purple-50/50 dark:hover:bg-slate-800/80 transition-all shadow-sm select-none ${activeAccordion === 'gamification' ? 'border-purple-400 dark:border-amber-500/50 rounded-b-none' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeAccordion === 'gamification' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40 shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="text-right">
                    <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">سياسات النقاط والمكافآت التلقائية</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">تحديد نقاط الحضور لكل محاضرة، ومكافآت التكريم الكامل بالدورة</p>
                  </div>
                </div>
                <div>
                  {activeAccordion === 'gamification' ? <ChevronUp className="w-5 h-5 text-purple-600 dark:text-purple-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                </div>
              </div>

              {activeAccordion === 'gamification' && (
                <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-800 rounded-b-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    سياسات النقاط والمكافآت التلقائية
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">نقاط الحضور لكل محاضرة</label>
                      <input
                        type="number"
                        value={settings.pointsPerAttendance ?? 0}
                        onChange={(e) =>
                          setSettings({ ...settings, pointsPerAttendance: Number(e.target.value) })
                        }
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-purple-800 dark:text-amber-300 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">مكافأة الالتزام الكامل بالدورة</label>
                      <input
                        type="number"
                        value={settings.pointsPerFullAttendanceBonus ?? 0}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            pointsPerFullAttendanceBonus: Number(e.target.value)
                          })
                        }
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-purple-800 dark:text-amber-300 font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-black text-xs shadow-md shadow-purple-900/20 transition-all"
              >
                <Save className="w-4 h-4 text-amber-300" />
                <span>{isSaving ? 'جاري الحفظ...' : 'حفظ الإعدادات العامة'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB: Theme & Palette Settings */}
      {activeMainTab === 'themes' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-900/30 border border-purple-300 dark:border-purple-500/40 flex items-center justify-center text-purple-700 dark:text-purple-300 shrink-0 shadow-sm">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    تخصيص ألوان ومظهر المنصة بالكامل (Theme Studio)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    اختر المظهر اللوني والسمة التي تناسبك ليتم تطبيقها فوراً على كامل النظام وقواعد البيانات
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-black text-xs shadow-md shadow-purple-900/20 transition-all cursor-pointer"
                >
                  {themeConfig.isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-amber-300" />}
                  <span>{themeConfig.isDark ? "التحويل للوضع النهاري" : "التحويل للوضع الليلي"}</span>
                </button>
              </div>
            </div>

            {/* Current Active Theme Preview Banner */}
            <div
              className="p-4 rounded-2xl border transition-all duration-300 shadow-inner flex flex-col md:flex-row md:items-center justify-between gap-4"
              style={{
                background: `linear-gradient(135deg, ${themeConfig.colors.bgMainGradientStart} 0%, ${themeConfig.colors.bgMainGradientMid} 50%, ${themeConfig.colors.bgMainGradientEnd} 100%)`,
                borderColor: themeConfig.colors.border
              }}
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">الوضع المفعل حالياً:</span>
                  <span
                    className="text-xs font-black px-2.5 py-0.5 rounded-full border shadow-sm flex items-center gap-1.5"
                    style={{
                      backgroundColor: themeConfig.colors.accentLight,
                      borderColor: themeConfig.colors.accent,
                      color: themeConfig.colors.accentText
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    {themeConfig.name}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">{themeConfig.description}</p>
              </div>
            </div>

            {/* Presets Grid in Settings */}
            <div className="pt-2">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                اختر وضع العرض المفضل لديك:
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {AVAILABLE_THEMES.map((t) => {
                  const isSelected = currentThemeId === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setThemeId(t.id);
                        showToast(`تم التفعيل بنجاح (${t.name})`, 'success');
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between group ${
                        isSelected
                          ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-600 shadow-md ring-2 ring-purple-600/30'
                          : 'bg-slate-50 dark:bg-slate-900/60 hover:bg-purple-50/50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-700/70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-sm ${t.isDark ? 'bg-slate-950 text-purple-400 border-slate-800' : 'bg-white text-purple-700 border-purple-200'}`}>
                          {t.isDark ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
                        </div>
                        <div>
                          <h5 className="font-bold text-sm text-slate-900 dark:text-slate-100">{t.name}</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.description}</p>
                        </div>
                      </div>

                      {isSelected && (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40">
                          مفعل
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Roles & Permissions */}
      {activeMainTab === 'roles_permissions' && (
        <div className="space-y-4">
        {/* Desktop Application Settings & Quick Launch Card */}
        <div className="bg-gradient-to-l from-indigo-950/20 via-slate-900/10 to-transparent p-4 sm:p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100 dark:border-indigo-900/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                    تطبيق الديسكتوب والويندوز والتحديثات التلقائية
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    Windows Desktop
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  التحكم في وضع التشغيل (الوضع المزدوج LAN + السحابة)، الصلاحية الافتراضية، التحديثات عبر GitHub، وتعيين رمز الحماية
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  const desktopBridge = (window as any).nagahDesktop;
                  if (desktopBridge && typeof desktopBridge.openSettings === 'function') {
                    desktopBridge.openSettings();
                  } else {
                    showToast('نافذة إعدادات الديسكتوب متاحة عند تشغيل التطبيق المثبت على جهازك (Windows). الاختصار: Ctrl + Shift + Alt + S', 'info');
                  }
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>فتح لوحة إعدادات وصلاحيات الديسكتوب</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                ⌨️ اختصار الفتح السريع:
              </span>
              <kbd className="font-mono text-[11px] font-bold px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 border border-slate-300 dark:border-slate-600 inline-block" dir="ltr">
                Ctrl + Shift + Alt + S
              </kbd>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                يفتح نافذة الإعدادات المحمية في أي وقت ومن أي شاشة داخل تطبيق الديسكتوب.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                🔄 التحديثات التلقائية:
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                يتحقق التطبيق تلقائياً من وجود تحديث جديد عند التشغيل أو عبر زر <strong>"التحقق من التحديثات"</strong> داخل نافذة الإعدادات.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                🌐 وضع التشغيل المزدوج (الوضع المحلي + وضع السحابة):
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                يعمل المعمل في الوضع المحلي بأقصى سرعة وصفر استهلاك للكوتة، بينما تتزامن بيانات الطلاب والمدربين مع وضع السحابة تلقائياً.
              </p>
            </div>
          </div>
        </div>

        {/* Roles & Permissions Editor Card */}
        <div className="space-y-1">
          <div
            onClick={() => setActiveAccordion(activeAccordion === 'roles_permissions' ? null : 'roles_permissions')}
            className={`flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-purple-50/50 dark:hover:bg-slate-800/80 transition-all shadow-sm select-none ${activeAccordion === 'roles_permissions' ? 'border-purple-400 dark:border-amber-500/50 rounded-b-none' : ''}`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeAccordion === 'roles_permissions' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40 shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                <Key className="w-5 h-5" />
              </div>
              <div className="text-right">
                <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">إدارة أدوار وصلاحيات مجموعات المستخدمين</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">التحكم في صلاحيات الوصول لصفحات وخدمات النظام لكل دور وظيفي</p>
              </div>
            </div>
            <div>
              {activeAccordion === 'roles_permissions' ? <ChevronUp className="w-5 h-5 text-purple-600 dark:text-purple-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
            </div>
          </div>

          {activeAccordion === 'roles_permissions' && (
            <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-800 rounded-b-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Key className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              إدارة أدوار المستخدمين وصلاحيات الصفحات والخدمات
            </h3>
            <button
              type="button"
              onClick={handleAddCustomRole}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-black shadow-md shadow-purple-900/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span>إضافة دور مخصص جديد</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            تتيح لك هذه اللوحة كمدير عام النظام التحكم في المسميات العربية للأدوار، وتعديل صلاحيات الوصول لصفحات النظام المختلفة، أو إضافة أدوار جديدة تماماً.
          </p>

          <div className="space-y-4">
            {(settings.rolePermissions || []).map((roleItem, index) => (
              <div
                key={roleItem.id}
                className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/50 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex flex-1 items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-purple-100 dark:bg-slate-800 text-purple-800 dark:text-slate-400">
                      ID: {roleItem.id}
                    </span>
                    <input
                      type="text"
                      value={roleItem.title}
                      onChange={(e) => handleUpdateRoleField(index, 'title', e.target.value)}
                      className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-slate-100 text-xs font-bold focus:border-purple-500 focus:outline-none"
                      placeholder="اسم الدور (مثال: منسق خارجي)..."
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    {roleItem.isSystem ? (
                      <span className="text-[9px] bg-purple-100 dark:bg-amber-500/10 border border-purple-200 dark:border-amber-500/20 text-purple-800 dark:text-amber-400 font-bold px-2 py-0.5 rounded-md">
                        دور محمي بالنظام
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(roleItem.id)}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 flex items-center gap-1 font-bold bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-500/20 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف الدور</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">وصف الدور</label>
                  <input
                    type="text"
                    value={roleItem.description}
                    onChange={(e) => handleUpdateRoleField(index, 'description', e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-300 text-xs focus:border-purple-500 focus:outline-none"
                    placeholder="اكتب وصفاً مختصراً لصلاحيات ومسؤوليات هذا الدور..."
                  />
                </div>

                {/* Permissions Checkboxes Grid */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-300 block">الصفحات المصرح بدخولها لهذا الدور:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-[10px]">
                    {availablePermissions.map((perm) => {
                      const isChecked = roleItem.permissions.includes(perm.id) || roleItem.id === 'super_admin';
                      return (
                        <label
                          key={perm.id}
                          className={`flex items-center gap-2 p-1.5 rounded-xl border transition-all cursor-pointer select-none ${
                            isChecked
                              ? 'bg-purple-100/70 dark:bg-purple-900/30 border-purple-300 dark:border-purple-500/40 text-purple-900 dark:text-purple-300 font-bold'
                              : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-purple-300 text-slate-600 dark:text-slate-400'
                          } ${roleItem.id === 'super_admin' ? 'cursor-not-allowed opacity-80 animate-none' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={roleItem.id === 'super_admin'}
                            onChange={(e) => handleTogglePermission(index, perm.id, e.target.checked)}
                            className="w-3.5 h-3.5 text-purple-600 bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-800 rounded focus:ring-purple-500"
                          />
                          <span className="font-bold">{perm.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-black text-xs shadow-md shadow-purple-900/20 transition-all"
          >
            <Save className="w-4 h-4 text-amber-300" />
            <span>{isSaving ? 'جاري الحفظ...' : 'حفظ مصفوفة الصلاحيات'}</span>
          </button>
        </div>
        </div>
      )}

      {/* TAB 4: User Management */}
      {activeMainTab === 'users' && (
        <div className="space-y-4">
      {/* User Management Section */}
      <div className="space-y-1">
        <div
          onClick={() => setActiveAccordion(activeAccordion === 'user_management' ? null : 'user_management')}
          className={`flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-purple-50/50 dark:hover:bg-slate-800/80 transition-all shadow-sm select-none ${activeAccordion === 'user_management' ? 'border-purple-400 dark:border-amber-500/50 rounded-b-none' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeAccordion === 'user_management' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/40 shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="text-right">
              <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">إدارة حسابات مستخدمي وموظفي النظام</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">إضافة وتعديل حسابات موظفي الاستقبال، الإدارة العامة والمدربين</p>
            </div>
          </div>
          <div>
            {activeAccordion === 'user_management' ? <ChevronUp className="w-5 h-5 text-purple-600 dark:text-purple-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
          </div>
        </div>

        {activeAccordion === 'user_management' && (
          <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-800 rounded-b-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Building className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            إدارة المستخدمين وصلاحيات الدخول
          </h3>
          <button
            onClick={() => {
              setIsCreatingUser(true);
              setEditingUser({
                username: '',
                fullName: '',
                role: 'receptionist',
                password: '',
                status: 'active'
              });
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs shadow-md shadow-purple-900/20 transition-all"
          >
            <UserPlus className="w-4 h-4 text-amber-300" />
            <span>إضافة مستخدم جديد</span>
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-purple-50/70 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs">
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700">الاسم</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700">اسم المستخدم (الدخول)</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700">الدور والصلاحية</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {users.map(user => (
                <tr key={user.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-purple-50/30 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="p-3 text-slate-900 dark:text-slate-200 font-bold">{user.fullName}</td>
                  <td className="p-3 text-slate-500 dark:text-slate-400">{user.username}</td>
                  <td className="p-3">
                    <span className="bg-purple-100 dark:bg-slate-900 px-2 py-1 rounded text-xs text-purple-800 dark:text-amber-400 border border-purple-200 dark:border-slate-700 font-bold">
                      {settings.rolePermissions?.find((r: any) => r.id === user.role)?.title || user.role}
                    </span>
                  </td>
                  <td className="p-3 text-left">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setIsCreatingUser(false);
                          setEditingUser({ ...user, password: '' });
                        }}
                        className="text-xs text-purple-700 dark:text-blue-400 hover:text-purple-800 bg-purple-50 dark:bg-blue-500/10 px-3 py-1 rounded border border-purple-200 dark:border-transparent transition-colors font-bold"
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 bg-rose-50 dark:bg-rose-500/10 px-3 py-1 rounded border border-rose-200 dark:border-transparent transition-colors font-bold"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
          </div>
        )}
      </div>
        </div>
      )}

      {/* User Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-700 rounded-3xl p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">{isCreatingUser ? 'إضافة مستخدم جديد' : 'تعديل حساب المستخدم'}</h3>
            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  value={editingUser.fullName}
                  onChange={e => setEditingUser({ ...editingUser, fullName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">اسم المستخدم (للدخول)</label>
                <input
                  type="text"
                  required
                  value={editingUser.username}
                  onChange={e => setEditingUser({ ...editingUser, username: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">{isCreatingUser ? 'كلمة المرور' : 'كلمة المرور (اتركها فارغة لعدم التغيير)'}</label>
                <input
                  type="password"
                  required={isCreatingUser}
                  value={editingUser.password || ''}
                  onChange={e => setEditingUser({ ...editingUser, password: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">الصلاحية / الدور</label>
                <select
                  value={editingUser.role}
                  onChange={e => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                >
                  {(settings.rolePermissions || []).map(r => (
                    <option key={r.id} value={r.id}>{r.title}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setIsCreatingUser(false);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-sm font-bold shadow-md shadow-purple-900/20"
                >
                  {isCreatingUser ? 'إنشاء حساب' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: System Reset */}
      {activeMainTab === 'reset' && (
        <div className="space-y-4">

      {/* Factory & Data Reset Section - Strict Manager Only Access */}
      <div className="space-y-1">
        <div
          onClick={() => setActiveAccordion(activeAccordion === 'reset_system' ? null : 'reset_system')}
          className={`flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/40 rounded-2xl cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-750/90 transition-all shadow-sm select-none ${activeAccordion === 'reset_system' ? 'border-rose-400 dark:border-rose-500/50 rounded-b-none text-rose-600 dark:text-rose-300' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeAccordion === 'reset_system' ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/40' : 'bg-rose-50 dark:bg-slate-900 text-rose-600 dark:text-rose-400'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-right">
              <h3 className="font-black text-xs sm:text-sm text-rose-700 dark:text-rose-300">منطقة الخطر: تصفير أقسام النظام وضبط المصنع</h3>
              <p className="text-[11px] text-slate-500 dark:text-rose-400/80 mt-0.5">تفريغ وحذف سجلات المتدربين، الحسابات، الحضور والغياب أو ضبط المصنع (خاص بالمدير)</p>
            </div>
          </div>
          <div>
            {activeAccordion === 'reset_system' ? <ChevronUp className="w-5 h-5 text-rose-600 dark:text-rose-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
          </div>
        </div>

        {activeAccordion === 'reset_system' && (
          <div className="p-5 bg-white dark:bg-slate-800/90 border-x border-b border-rose-200 dark:border-rose-500/40 rounded-b-2xl mb-4 space-y-4 shadow-sm">
            {!isManager ? (
              <div className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3 text-center">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-100 dark:bg-amber-500/10 border border-purple-200 dark:border-amber-500/20 flex items-center justify-center text-purple-700 dark:text-amber-400">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-200">تصفير وإعادة ضبط النظام (مقيد)</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
                  خاصية تصفير وحذف بيانات النظام مقيدة ومتاحة حصرياً لحسابات <span className="text-purple-700 dark:text-amber-400 font-bold">المدير العام (Super Admin)</span> أو مدير النظام للحفاظ على أمان وسرية بيانات المتدربين والخزينة.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-rose-100 dark:border-rose-500/30">
            <h3 className="font-bold text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              تصفير وإعادة تعيين النظام (صلاحيات المدير العام فقط)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAllReset(true)}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-all"
              >
                تحديد الكل
              </button>
              <button
                type="button"
                onClick={() => handleSelectAllReset(false)}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg transition-all"
              >
                إلغاء التحديد
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            يمكنك تصفير أقسام محددة بشكل مخصص أو تصفير النظام بالكامل وإعادة ضبط المصنع (تفريغ السجلات مع إبقاء الهيكل الأساسي والفروع).
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.trainees}
                onChange={e => setResetOptions({ ...resetOptions, trainees: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير المتدربين والاشتراكات</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.payments}
                onChange={e => setResetOptions({ ...resetOptions, payments: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير سندات القبض والخزينة</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.expenses}
                onChange={e => setResetOptions({ ...resetOptions, expenses: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير سجل المصروفات</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.trainers}
                onChange={e => setResetOptions({ ...resetOptions, trainers: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير المدربين والتسويات</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.courses}
                onChange={e => setResetOptions({ ...resetOptions, courses: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير الدورات والمجموعات</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.attendance}
                onChange={e => setResetOptions({ ...resetOptions, attendance: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير سجلات الحضور والغياب</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.exams}
                onChange={e => setResetOptions({ ...resetOptions, exams: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير الاختبارات والنتائج</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.screenshotsArchive}
                onChange={e => setResetOptions({ ...resetOptions, screenshotsArchive: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير أرشيف لقطات الشاشة</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.auditLogs}
                onChange={e => setResetOptions({ ...resetOptions, auditLogs: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير سجل العمليات (Audit)</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.treasuryNet}
                onChange={e => setResetOptions({ ...resetOptions, treasuryNet: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">تصفير الخزينة بالكامل</span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-3 gap-3 flex-wrap border-t border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenResetModal(false)}
                disabled={isResetting || !Object.values(resetOptions).some(Boolean)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>تصفير الأقسام المحددة</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenResetModal(true)}
                disabled={isResetting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white font-bold text-xs shadow-md border border-red-500/50 transition-all"
              >
                <AlertTriangle className="w-4 h-4 text-amber-300" />
                <span>🔥 تصفير وضبط المصنع الكامل</span>
              </button>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              * سيتم طلب تأكيد إضافي قبل تنفيذ أي حذف
            </span>
          </div>
        </div>
      )}
            </div>
          )}
        </div>
        </div>
      )}

      {/* Interactive Custom Confirmation Modal (No window.confirm) */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-500/50 rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
                <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl">
                  <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-slate-100">
                    {isFullResetTarget ? 'تأكيد تصفير وإعادة ضبط المصنع الكاملة' : 'تأكيد تصفير الأقسام المحددة'}
                  </h3>
                  <p className="text-xs text-rose-600 dark:text-rose-300 font-bold mt-0.5">
                    إجراء إداري حساس لا يمكن التراجع عنه
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowResetConfirmModal(false)}
                disabled={isResetting}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {isFullResetTarget ? (
                <p className="text-rose-700 dark:text-rose-300 font-bold">
                  ⚠️ سيتم حذف وتفريغ كافة المتدربين، المدربين، الدورات، الحسابات، الخزينة، الحضور، والاختبارات نهائياً وإعادة النظام لحالته الأولية النظيفة.
                </p>
              ) : (
                <>
                  <p className="text-slate-900 dark:text-slate-300 font-bold mb-2">الأقسام التي سيتم تصفيرها الآن:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {resetOptions.trainees && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">المتدربون والاشتراكات</span>}
                    {resetOptions.payments && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">المدفوعات والخزينة</span>}
                    {resetOptions.expenses && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">المصروفات</span>}
                    {resetOptions.trainers && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">المدربون والتسويات</span>}
                    {resetOptions.courses && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">الدورات والمجموعات</span>}
                    {resetOptions.attendance && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">سجلات الحضور</span>}
                    {resetOptions.exams && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">الاختبارات والنتائج</span>}
                    {resetOptions.screenshotsArchive && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">أرشيف الشاشات</span>}
                    {resetOptions.treasuryNet && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">الخزينة وصافي الأرباح</span>}
                    {resetOptions.auditLogs && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">سجل العمليات</span>}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                disabled={isResetting}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all"
              >
                إلغاء والتراجع
              </button>

              <button
                type="button"
                onClick={handleExecuteResetConfirmed}
                disabled={isResetting}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
              >
                {isResetting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جاري التصفير وإعادة التهيئة...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>نعم، متأكد وأرغب في تنفيذ التصفير الآن</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Sheets Hub Modal */}
      <GoogleSheetsHubModal
        isOpen={isGoogleSheetsModalOpen}
        onClose={() => setIsGoogleSheetsModalOpen(false)}
      />

      {/* Google Workspace Hub Modal */}
      <GoogleWorkspaceHubModal
        isOpen={isGoogleWorkspaceModalOpen}
        onClose={() => setIsGoogleWorkspaceModalOpen(false)}
      />
    </div>
  );
};
