import React, { useState, useEffect } from 'react';
import { normalizeSecretDigits } from '../utils/normalizeDigits';
import { readExcelFileSheets } from '../utils/excelHelper';
import { useCenter } from '../context/CenterContext';
import { ElectronicPaymentWidget } from '../components/ElectronicPaymentWidget';
import { getPublicParentPortalUrl, getPublicStudentPortalUrl } from '../utils/urlHelper';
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
    centerName: 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª',
    phone: '01001500686',
    vodafoneCash: '01001500686',
    instapay: 'm_bkeet@instapay',
    email: 'm_bkeet@yahoo.com',
    address: 'Ø´Ø§Ø±Ø¹ Ø§Ù„ØªØ­Ø±ÙŠØ± - Ø§Ù„Ø¯Ù‚ÙŠ - Ø§Ù„Ø¬ÙŠØ²Ø©',
    currency: 'Ø¬.Ù…',
    taxNumber: '100-293-847',
    allowOnlineRegistration: true,
    pointsPerAttendance: 5,
    pointsPerFullAttendanceBonus: 20,
    traineeCodePrefix: 'A',
    rolePermissions: []
  });

  const availablePermissions = ALL_PERMISSIONS;

  const handleAddCustomRole = () => {
    const roleId = 'custom_' + Date.now().toString(36).substring(4);
    const newRole: RolePermissionConfig = {
      id: roleId,
      title: 'Ø¯ÙˆØ± Ø¬Ø¯ÙŠØ¯ Ù…Ø®ØµØµ',
      description: 'ÙˆØµÙ Ù„Ù„Ø¯ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯ ÙˆØ§Ù„Ù…Ù‡Ù…Ø§Øª Ø§Ù„ØªØ§Ø¨Ø¹Ø© Ù„Ù‡',
      permissions: ['dashboard', 'trainees']
    };
    setSettings((prev) => ({
      ...prev,
      rolePermissions: [...(prev.rolePermissions || []), newRole]
    }));
    showToast('ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø¯ÙˆØ± Ø¬Ø¯ÙŠØ¯ Ù…Ø®ØµØµ! ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© Ø§Ø³Ù…Ù‡ ÙˆØªØ¹Ø¯ÙŠÙ„ ØµÙ„Ø§Ø­ÙŠØ§ØªÙ‡ Ø«Ù… Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª.', 'info');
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
    showToast('ØªÙ… Ø¥Ø²Ø§Ù„Ø© Ø§Ù„Ø¯ÙˆØ± Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ø¤Ù‚ØªØ©ØŒ Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ù„ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ø­Ø°Ù Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ.', 'warning');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ø­Ø¬Ù… Ù…Ù„Ù Ø§Ù„Ø´Ø¹Ø§Ø± ÙƒØ¨ÙŠØ±ØŒ ÙŠÙØ¶Ù„ Ø§Ø®ØªÙŠØ§Ø± ØµÙˆØ±Ø© Ø£Ù‚Ù„ Ù…Ù† 5 Ù…ÙŠØ¬Ø§Ø¨Ø§ÙŠØª Ù„Ø³Ø±Ø¹Ø© Ø§Ù„ØªØ­Ù…ÙŠÙ„', 'warning');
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
        showToast('ØªÙ… Ø±ÙØ¹ ÙˆØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø´Ø¹Ø§Ø± Ø§Ù„Ø¹Ø§Ù… Ø¨Ù†Ø¬Ø§Ø­! Ø§Ø¶ØºØ· "Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª" Ù„ØªØ«Ø¨ÙŠØªÙ‡ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ðŸ–¼ï¸âœ¨', 'success');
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
    showToast('ØªÙ…Øª Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø´Ø¹Ø§Ø± Ø§Ù„Ù…Ø¹ØªÙ…Ø¯ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ø¨Ù†Ø¬Ø§Ø­ ðŸ”„', 'info');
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
        showToast(res.error || 'ØªØ¹Ø°Ø± Ø§Ø®ØªÙŠØ§Ø± Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù„Ø§Ø¨', res.needsNewTab ? 'warning' : 'error');
        return;
      }
      await refreshLaptopStatus();
      showToast(`ØªÙ… Ø±Ø¨Ø· Ù…Ø¬Ù„Ø¯ (${res.folderName}) Ø¨Ù†Ø¬Ø§Ø­ â€” Ø³ÙŠØªÙ… Ø§Ù„Ø­ÙØ¸ ÙÙŠÙ‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹.`, 'success');
      try {
        const backupData = await api.getBackupData();
        await saveFullBackupToLaptop(backupData, true);
        await refreshLaptopStatus();
      } catch {
        // Folder is already linked; background watcher will write on next cycle
      }
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø±Ø¨Ø· Ø§Ù„Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù…Ø­Ù„ÙŠ', 'error');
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
        showToast(`ØªÙ… Ø­ÙØ¸ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ø¯Ø§Ø®Ù„ Ù…Ø¬Ù„Ø¯ (${res.folderName}) Ø¹Ù„Ù‰ Ø§Ù„Ù„Ø§Ø¨ ÙˆÙ‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ù…ØªØµÙØ­.`, 'success');
      } else {
        showToast('ØªÙ… Ø­ÙØ¸ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„ÙƒØ§Ù…Ù„Ø© ÙÙŠ ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ù…Ø­Ù„ÙŠ (IndexedDB) Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ.', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø§Ù„Ù†Ø³Ø®Ø© Ù…Ø­Ù„ÙŠØ§Ù‹', 'error');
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
        showToast('Ù„Ø§ ØªÙˆØ¬Ø¯ Ù†Ø³Ø®Ø© Ù…Ø­Ù„ÙŠØ© Ù…Ø­ÙÙˆØ¸Ø© ÙÙŠ Ø§Ù„Ù…Ø¬Ù„Ø¯ Ø£Ùˆ Ø§Ù„Ù…ØªØµÙØ­ Ø¨Ø¹Ø¯.', 'warning');
        return;
      }
      await api.restoreBackupData(data);
      showToast('ØªÙ…Øª Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù† Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¨Ù†Ø¬Ø§Ø­!', 'success');
      refreshAll();
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ù…Ù† Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ', 'error');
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
        showToast(`ØªÙ… Ø£Ø±Ø´ÙØ© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù‚Ø¯ÙŠÙ…Ø© ÙÙŠ (${res.archiveFilename}) Ø¯Ø§Ø®Ù„ Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù„Ø§Ø¨ ÙˆØªØ¬Ø¯ÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø­Ø© Ø¨Ù†Ø¬Ø§Ø­.`, 'success');
      } else if (res.downloadedFallback) {
        showToast(`ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ø£Ø±Ø´ÙŠÙ (${res.archiveFilename}) Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ ÙˆØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¨Ù†Ø¬Ø§Ø­.`, 'success');
      } else {
        showToast(`ØªÙ… ØªØ¬Ø¯ÙŠØ¯ ÙˆØªÙ†Ø¸ÙŠÙ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ (${res.clearedItemsCount} Ø¹Ù†ØµØ± Ù…Ø¤Ù‚Øª).`, 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ', 'error');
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
  const [archiveTermTitle, setArchiveTermTitle] = useState('Ø§Ù„ØªØ±Ù… Ø§Ù„Ø£ÙˆÙ„ 2026/2027');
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
        termTitle: archiveTermTitle.trim() || 'ÙØµÙ„ Ø¯Ø±Ø§Ø³ÙŠ Ù…Ø¤Ø±Ø´Ù',
        clearExams: archiveSections.clearExams,
        clearExamResults: archiveSections.clearExamResults,
        clearAttendance: archiveSections.attendance,
        clearHomeworkSubmissions: archiveSections.homeworks
      });
      if (res?.success) {
        if (res.archive) setTermArchives(prev => [res.archive, ...prev]);
        setShowArchiveConfirm(false);
        showToast(res.message || 'ØªÙ…Øª Ø£Ø±Ø´ÙØ© Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ ÙˆØ§Ù„ØªØ±Ø­ÙŠÙ„ Ù„Ù„ØªØ±Ù… Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ù…Ø¹ Ø§Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ø£Ø±ØµØ¯Ø© ÙˆØ§Ù„Ø¯ÙˆØ±Ø§Øª!', 'success');
        refreshAll();
      }
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± ØªÙ†ÙÙŠØ° Ø£Ø±Ø´ÙØ© Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ', 'error');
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
      showToast(hasPass ? 'ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ø£Ø±Ø´ÙŠÙ Ø§Ù„ÙØµÙ„ Ù…Ø´ÙØ±Ø§Ù‹ Ø¨Ù€ AES-256 ðŸ”' : 'ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù Ø£Ø±Ø´ÙŠÙ Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø¨Ù†Ø¬Ø§Ø­', 'success');
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± ØªØ¬Ù‡ÙŠØ² Ù…Ù„Ù Ø§Ù„Ø£Ø±Ø´ÙŠÙ', 'error');
    }
  };

  const handleUploadTermArchiveToDrive = async (arch: any) => {
    if (!isOwnerSuperAdmin) {
      showToast('Ø§Ù„Ø±ÙØ¹ Ø¥Ù„Ù‰ Google Drive Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ Ù…ØªØ§Ø­ Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙ‚Ø· â€” ÙŠÙ…ÙƒÙ†Ùƒ ØªÙ†Ø²ÙŠÙ„ Ø§Ù„Ø£Ø±Ø´ÙŠÙ Ù…Ø­Ù„ÙŠØ§Ù‹ Ø¨ØµÙŠØºØ© JSON.', 'info');
      return;
    }
    setUploadingArchiveId(arch.id);
    try {
      const res = await GoogleDriveService.uploadTermArchive(arch, archivePassword.trim() || undefined);
      showToast(
        res.encrypted
          ? `ØªÙ… Ø±ÙØ¹ Ø§Ù„Ø£Ø±Ø´ÙŠÙ Ø§Ù„Ù…Ø´ÙØ± Ø¥Ù„Ù‰ Google Drive (${res.fileName}) ðŸ”â˜ï¸`
          : `ØªÙ… Ø±ÙØ¹ Ø§Ù„Ø£Ø±Ø´ÙŠÙ Ø¥Ù„Ù‰ Google Drive (${res.fileName}) â˜ï¸`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± Ø±ÙØ¹ Ø§Ù„Ø£Ø±Ø´ÙŠÙ Ø¥Ù„Ù‰ Google Drive', 'error');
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
      showToast('Ø¹Ø°Ø±Ø§Ù‹ØŒ Ø¹Ù…Ù„ÙŠØ© ØªØµÙÙŠØ± Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù‚ØªØµØ±Ø© Ø­ØµØ±ÙŠØ§Ù‹ Ø¹Ù„Ù‰ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ù…Ø¯ÙŠØ± Ø§Ù„Ø¹Ø§Ù… Ù„Ø¶Ù…Ø§Ù† Ø£Ù…Ø§Ù† Ø§Ù„Ù†Ø¸Ø§Ù….', 'error');
      return;
    }
    if (!isFull && !Object.values(resetOptions).some(Boolean)) {
      showToast('Ø§Ù„Ø±Ø¬Ø§Ø¡ ØªØ­Ø¯ÙŠØ¯ Ù‚Ø³Ù… ÙˆØ§Ø­Ø¯ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ù„ØªØµÙÙŠØ±Ù‡', 'error');
      return;
    }
    setIsFullResetTarget(isFull || resetOptions.fullReset);
    setShowResetConfirmModal(true);
  };

  const handleExecuteResetConfirmed = async () => {
    if (!isManager) {
      showToast('ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨ØªÙ†ÙÙŠØ° Ù‡Ø°Ø§ Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡.', 'error');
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
      showToast('ØªÙ… ØªØµÙÙŠØ± ÙˆØ¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø­Ø¯Ø¯Ø© Ø¨Ù†Ø¬Ø§Ø­ ØªØ§Ù…! ðŸ”„', 'success');
      setShowResetConfirmModal(false);
      refreshAll();
      // Reload application state
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø¹Ù…Ù„ÙŠØ© Ø§Ù„ØªØµÙÙŠØ±', 'error');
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
      showToast('Ø±Ø¨Ø· Google Drive Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ Ù…ØªØ§Ø­ Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ (Super Admin) ÙÙ‚Ø· Ø­ØªÙ‰ Ù„Ø§ ØªÙØ®Ø²Ù‘ÙŽÙ† Ù…Ù„ÙØ§Øª Ø§Ù„Ù…Ø±ÙƒØ² Ø¹Ù„Ù‰ Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ù…ÙˆØ¸ÙÙŠÙ†.', 'info');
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
        driveMasterOwnerName: gUser?.name || user?.name || 'Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
        driveMasterLinkedAt: new Date().toISOString(),
        driveMasterFolderId: folderId || settings.driveMasterFolderId || ''
      };
      setSettings(nextSettings);
      await api.updateSettings(nextSettings).catch(() => {});
      refreshAll();
      showToast('ØªÙ… Ø±Ø¨Ø· Ø­Ø³Ø§Ø¨ Google Drive Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ Ù„Ù„Ù…Ø§Ù„Ùƒ Ø¨Ù†Ø¬Ø§Ø­! â˜ï¸', 'success');
      fetchDriveBackups(token);
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('invalid_client') || msg.includes('Client was not found') || msg.includes('401')) {
        showToast('Ù…Ø¹Ø±Ù Ø¹Ù…ÙŠÙ„ Google OAuth ØºÙŠØ± Ù…ÙØ¹Ù„ ÙÙŠ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø§Ù„Ø­Ø§Ù„ÙŠ. Ù†Ù†ØµØ­ Ø¨Ø§Ù„Ø§Ø¹ØªÙ…Ø§Ø¯ Ø¹Ù„Ù‰ Ø§Ù„Ø­ÙØ¸ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ù‚Ø±Øµ Ø§Ù„Ù…Ø­Ù„ÙŠ Ø£Ùˆ ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù JSON.', 'error');
      } else {
        showToast(msg || 'ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ù€ Google Drive', 'error');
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
    showToast('ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø±Ø¨Ø· Ø­Ø³Ø§Ø¨ Google Drive Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ', 'info');
  };

  const handleBackupToGoogleDrive = async () => {
    if (!isOwnerSuperAdmin) {
      showToast('Ø±ÙØ¹ Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ© Ø¥Ù„Ù‰ Google Drive Ù…ØªØ§Ø­ Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙ‚Ø· â€” Ø§Ø³ØªØ®Ø¯Ù… Ø§Ù„Ø­ÙØ¸ Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ø¬Ù‡Ø§Ø².', 'info');
      return;
    }
    setIsSyncingDrive(true);
    try {
      const backupData = await api.getBackupData();
      const res = await GoogleDriveService.uploadBackup(backupData);
      showToast(`ØªÙ… Ø±ÙØ¹ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ© (${res.fileName}) Ø¥Ù„Ù‰ Google Drive Ø§Ù„Ù…Ø§Ù„Ùƒ Ø¨Ù†Ø¬Ø§Ø­! â˜ï¸ðŸš€`, 'success');
      fetchDriveBackups();
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø±ÙØ¹ Ø§Ù„Ù†Ø³Ø®Ø© Ø¥Ù„Ù‰ Google Drive', 'error');
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleRestoreFromGoogleDrive = async (fileId: string, fileName: string) => {
    if (!isOwnerSuperAdmin) {
      showToast('Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ù…Ù† Google Drive Ù…ØªØ§Ø­Ø© Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙ‚Ø·.', 'info');
      return;
    }
    setIsSyncingDrive(true);
    try {
      const data = await GoogleDriveService.downloadBackup(fileId);
      await api.restoreBackupData(data);
      showToast(`ØªÙ… Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ Ù…Ù† (${fileName}) Ø¨Ù†Ø¬Ø§Ø­! ðŸ”„`, 'success');
      refreshAll();
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù† Google Drive', 'error');
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.updateSettings(settings);
      showToast('ØªÙ… Ø­ÙØ¸ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ø¨Ù†Ø¬Ø§Ø­', 'success');
      refreshAll();
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª', 'error');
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
          showToast('ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ù…Ø·Ù„ÙˆØ¨Ø©', 'error');
          return;
        }
        const res = await api.createUser(editingUser);
        if (res.success) {
          setUsers([...users, res.user]);
          setEditingUser(null);
          setIsCreatingUser(false);
          showToast('ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø¨Ù†Ø¬Ø§Ø­', 'success');
        }
      } else {
        const res = await api.updateUser(editingUser.id, editingUser);
        if (res.success) {
          setUsers(users.map(u => u.id === editingUser.id ? res.user : u));
          setEditingUser(null);
          showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø¨Ù†Ø¬Ø§Ø­', 'success');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…', 'error');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!window.confirm('Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ØŸ')) return;
    try {
      const res = await api.deleteUser(id);
      if (res.success) {
        setUsers(users.filter(u => u.id !== id));
        showToast('ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø¨Ù†Ø¬Ø§Ø­', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…', 'error');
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
      showToast('ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ø¨Ù†Ø¬Ø§Ø­! ðŸ’¾', 'success');
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ©', 'error');
    }
  };

  const handleExportMigrationPackage = () => {
    try {
      showToast('Ø¬Ø§Ø±Ù Ø§Ø³ØªØ®Ø±Ø§Ø¬ ÙˆØªØµØ¯ÙŠØ± Ù‚Ø§Ø¹Ø¯Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ² ÙƒØ§Ù…Ù„Ø© ÙƒÙ…Ù„Ù Ø¥ÙƒØ³ÙŠÙ„ (.xlsx)...', 'info');
      api.exportFullDatabaseExcel();
      showToast('ØªÙ… Ø¨Ø¯Ø¡ ØªÙ†Ø²ÙŠÙ„ Ù‚Ø§Ø¹Ø¯Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ² ÙƒØ§Ù…Ù„Ø© ÙƒÙ…Ù„Ù Ø¥ÙƒØ³ÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­! ðŸ“Š', 'success');
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ ØªØµØ¯ÙŠØ± Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙƒØ¥ÙƒØ³ÙŠÙ„', 'error');
    }
  };

  
  const handleExportDeltaSyncPackage = async () => {
    try {
      showToast('Ø¬Ø§Ø±Ù ØªØ¬Ù…ÙŠØ¹ ÙˆØ­Ø²Ù… ØªØºÙŠÙŠØ±Ø§Øª Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª (Delta Sync) Ù…Ù†Ø° Ø¢Ø®Ø± ØªØµØ¯ÙŠØ±...', 'info');
      await api.exportDeltaSyncPackage();
      showToast('ØªÙ… ØªØµØ¯ÙŠØ± Ø­Ø²Ù…Ø© Ø§Ù„ÙØ±ÙˆÙ‚Ø§Øª (Delta Sync) Ø¨Ù†Ø¬Ø§Ø­! ðŸ“¦', 'success');
    } catch (err: any) {
      if (err.message === 'NO_CHANGES_DETECTED') {
        showToast('No Changes Detected: Ù„Ø§ ØªÙˆØ¬Ø¯ ØªØºÙŠÙŠØ±Ø§Øª Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù†Ø° Ø¢Ø®Ø± Ø¹Ù…Ù„ÙŠØ© ØªØµØ¯ÙŠØ±.', 'warning');
      } else {
        showToast(err.message || 'ÙØ´Ù„ ØªØµØ¯ÙŠØ± Ø­Ø²Ù…Ø© Ø§Ù„ÙØ±ÙˆÙ‚Ø§Øª', 'error');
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
          throw new Error('Ø§Ù„Ù…Ù„Ù Ø§Ù„Ù…Ø®ØªØ§Ø± Ù„ÙŠØ³ Ù…Ù„Ù JSON ØµØ­ÙŠØ­ (ÙŠØ¨Ø¯Ùˆ Ø£Ù†Ù‡ Ù…Ù„Ù HTML). ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ£ÙƒØ¯ Ù…Ù† Ø§Ø®ØªÙŠØ§Ø± Ù…Ù„Ù Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø§Ù„ØµØ­ÙŠØ­.');
        }
        const json = JSON.parse(textContent);
        await api.restoreBackupData(json);
        showToast('ØªÙ…Øª Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ Ø¨Ù†Ø¬Ø§Ø­! ðŸ”„', 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } catch (err: any) {
        showToast(err.message || 'Ø§Ù„Ù…Ù„Ù ØºÙŠØ± ØµØ§Ù„Ø­ Ø£Ùˆ ØªØ§Ù„Ù', 'error');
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
        if (cleanKey.includes('Ø·Ø§Ù„Ø¨') || cleanKey.includes('trainee') || cleanKey.includes('student')) {
          backupObj.trainees = rows;
          restoredCount += rows.length;
        } else if (cleanKey.includes('Ù…Ø¯Ø±Ø¨') || cleanKey.includes('trainer')) {
          backupObj.trainers = rows;
        } else if (cleanKey.includes('Ø¯ÙˆØ±Ø©') || cleanKey.includes('Ù…Ø§Ø¯Ø©') || cleanKey.includes('course')) {
          backupObj.courses = rows;
        } else if (cleanKey.includes('Ù…Ø¬Ù…ÙˆØ¹Ø©') || cleanKey.includes('group')) {
          backupObj.groups = rows;
        } else if (cleanKey.includes('ÙØ±Ø¹') || cleanKey.includes('branch')) {
          backupObj.branches = rows;
        } else if (cleanKey.includes('Ù…Ø§Ù„ÙŠ') || cleanKey.includes('payment') || cleanKey.includes('Ø¥ÙŠØµØ§Ù„')) {
          backupObj.payments = rows;
        }
      });

      if (Object.keys(backupObj).length > 0) {
        await api.restoreBackupData(backupObj);
        showToast(`ØªÙ…Øª Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø¨Ù†Ø¬Ø§Ø­ Ù…Ù† Ù…Ù„Ù Ø§Ù„Ø¥ÙƒØ³ÙŠÙ„ (${restoredCount} Ø·Ø§Ù„Ø¨ ÙˆØ³Ø¬Ù„)! ðŸ“Š`, 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        showToast('Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø£ÙˆØ±Ø§Ù‚ Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© ÙÙŠ Ù…Ù„Ù Ø§Ù„Ø¥ÙƒØ³ÙŠÙ„', 'warning');
      }
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ Ù‚Ø±Ø§Ø¡Ø© Ù…Ù„Ù Ø§Ù„Ø¥ÙƒØ³ÙŠÙ„', 'error');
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
              Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
              Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØŒ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ²ØŒ Ø§Ù„Ù…Ø¸Ø§Ù‡Ø±ØŒ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§ØªØŒ ÙˆØ§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ†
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
          <span className="truncate">Ø§Ù„Ù†Ø³Ø® ÙˆØ§Ù„ØªØ±Ø­ÙŠÙ„</span>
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
          <span className="truncate">Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ²</span>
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
          <span className="truncate">Ø§Ù„Ù…Ø¸Ø§Ù‡Ø± ÙˆØ§Ù„Ø£Ù„ÙˆØ§Ù†</span>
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
          <span className="truncate">Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª</span>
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
          <span className="truncate">Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙˆÙ†</span>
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
          <span className="truncate">ØªØµÙÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù…</span>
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
                    Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ ÙˆØªØµØ¯ÙŠØ±/Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Ø­ÙØ¸ ÙˆÙ†Ù‚Ù„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ù†ØªØ± ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ ({traineesCount} Ø·Ø§Ù„Ø¨) Ø¨Ø¶ØºØ·Ø© ÙˆØ§Ø­Ø¯Ø© ÙˆØ¨ØµÙŠØº JSON Ùˆ Excel
                  </p>
                </div>
              </div>

              {/* Instant Firestore Cloud Sync */}
              <button
                type="button"
                onClick={async () => {
                  showToast('Ø¬Ø§Ø±Ù Ù…Ø²Ø§Ù…Ù†Ø© ÙˆØªÙˆØ­ÙŠØ¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø¹ Ø§Ù„Ø³Ø­Ø§Ø¨Ø© Ø§Ù„Ù…Ø±ÙƒØ²ÙŠØ©...', 'info');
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
                      showToast(`ØªÙ…Øª Ù…Ø²Ø§Ù…Ù†Ø© (${result.syncedCount}) Ø³Ø¬Ù„ Ø¨Ù†Ø¬Ø§Ø­ Ù…Ø¹ Ø§Ù„Ø³Ø­Ø§Ø¨Ø©! â˜ï¸`, 'success');
                    } else {
                      showToast('ØªÙ…Øª Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø¨Ù†Ø¬Ø§Ø­', 'success');
                    }
                  } catch (e: any) {
                    showToast(e.message || 'ÙØ´Ù„ Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø³Ø­Ø§Ø¨Ø©', 'error');
                  }
                }}
                className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-bold rounded-2xl text-xs shadow-md transition-all cursor-pointer"
              >
                <CloudUpload className="w-4 h-4 text-amber-300" />
                <span>Ù…Ø²Ø§Ù…Ù†Ø© Ø³Ø­Ø§Ø¨ÙŠØ© ÙÙˆØ±ÙŠØ©</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {/* SECTION 1: EXPORT (ØªØµØ¯ÙŠØ±) */}
              <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                  <Download className="w-4 h-4 text-emerald-500" />
                  <span>ØªØµØ¯ÙŠØ± Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© (Export)</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ø­ÙØ¸ Ù†Ø³Ø®Ø© Ù…Ù† Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ² ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ Ø£Ùˆ Ù†Ù‚Ù„Ù‡Ø§ Ù„Ø£ÙŠ Ù…Ù†ØµØ© Ø£Ø®Ø±Ù‰.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {/* Export JSON */}
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-xl shadow-md shadow-purple-900/20 transition-all active:scale-95 cursor-pointer"
                    title="ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù JSON Ø´Ø§Ù…Ù„ Ù„Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>ØªØµØ¯ÙŠØ± Ù…Ù„Ù JSON</span>
                  </button>

                  {/* Export Excel */}
                  <button
                    type="button"
                    onClick={handleExportMigrationPackage}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md shadow-emerald-900/20 transition-all active:scale-95 cursor-pointer"
                    title="ØªØµØ¯ÙŠØ± Ø´ÙŠØª Excel Ù…Ù†Ø³Ù‚ Ù„Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ø¯ÙˆØ±Ø§Øª ÙˆØ§Ù„Ù…Ø§Ù„ÙŠØ©"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                    <span>ØªØµØ¯ÙŠØ± Ù…Ù„Ù Excel</span>
                  </button>
                </div>
              </div>

              {/* SECTION 2: IMPORT (Ø§Ø³ØªÙŠØ±Ø§Ø¯) */}
              <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                  <Upload className="w-4 h-4 text-indigo-500" />
                  <span>Ø§Ø³ØªÙŠØ±Ø§Ø¯ ÙˆØ§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© (Import)</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ù…Ø±ÙƒØ² Ù…Ù† Ù…Ù„Ù Ù…Ø­ÙÙˆØ¸ Ù…Ø³Ø¨Ù‚Ø§Ù‹ Ø¨ØµÙŠØºØ© JSON Ø£Ùˆ Excel.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {/* Import JSON */}
                  <label className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer">
                    <Upload className="w-4 h-4 text-purple-400" />
                    <span>Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ù…Ù„Ù JSON</span>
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
                    <span>Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ù…Ù„Ù Excel</span>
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
                  <span>Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ù„Ø§Ø¨ ÙˆØªØ¬Ø¯ÙŠØ¯Ù‡</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {laptopStatus?.diskBridgeConnected
                      ? `Ø®Ø¯Ù…Ø© Ø§Ù„Ù‡Ø§Ø±Ø¯ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø© Ù†Ø´Ø·Ø©: ${laptopStatus.diskBridgeDir || 'C:\\Nagah_Local_Storage'}`
                      : laptopStatus?.folderName
                      ? `Ø§Ù„Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù…Ø±Ø¨ÙˆØ·: ${laptopStatus.folderName}`
                      : 'ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ø¯Ø§Ø¦Ù… (OPFS + IndexedDB)'}
                  </span>
                  <span aria-hidden="true">Â·</span>
                  <span>
                    {laptopStatus?.diskBridgeConnected
                      ? 'ÙŠÙƒØªØ¨ Ø¹Ù„Ù‰ Ø§Ù„Ù‡Ø§Ø±Ø¯ Ø£ÙˆØªÙˆÙ…Ø§ØªÙŠÙƒ Ø¨Ø¯ÙˆÙ† Ø§Ù„Ù…ØªØµÙØ­ âœ“'
                      : laptopStatus?.hasHandle
                      ? laptopStatus.hasPermission
                        ? 'Ø§Ù„Ø¥Ø°Ù† Ù†Ø´Ø·'
                        : 'ÙŠØ­ØªØ§Ø¬ Ø¥Ø¹Ø§Ø¯Ø© ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¥Ø°Ù† Ø¹Ù†Ø¯ Ø§Ù„Ø­ÙØ¸'
                      : 'Ù„Ù… ÙŠØªÙ… ØªØ­Ø¯ÙŠØ¯ Ù…Ø¬Ù„Ø¯ Ø¨Ø¹Ø¯'}
                  </span>
                  {laptopStatus?.lastSavedAt && (
                    <>
                      <span aria-hidden="true">Â·</span>
                      <span>Ø¢Ø®Ø± Ø­ÙØ¸: {new Date(laptopStatus.lastSavedAt).toLocaleString('ar-EG')}</span>
                    </>
                  )}
                  {typeof laptopStatus?.estimatedBytes === 'number' && laptopStatus.estimatedBytes > 0 && (
                    <>
                      <span aria-hidden="true">Â·</span>
                      <span>
                        Ø§Ù„Ù…Ø³Ø§Ø­Ø© Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…Ø©: {(laptopStatus.estimatedBytes / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                ÙŠØªÙ… Ø­ÙØ¸ Ø§Ù„Ø¬Ù„Ø³Ø§Øª ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª ÙˆØ§Ù„Ø­Ø¶ÙˆØ± Ù…Ø­Ù„ÙŠØ§Ù‹ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ Ø¯ÙˆÙ† Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ ÙƒÙˆØªØ§ Ø§Ù„Ø³Ø­Ø§Ø¨Ø©. Ø§Ø®ØªØ± Ù…Ø¬Ù„Ø¯Ø§Ù‹ Ø¹Ù„Ù‰ Ø§Ù„Ù„Ø§Ø¨ Ù„Ø­ÙØ¸ Ø§Ù„Ù†Ø³Ø® Ù…Ø¨Ø§Ø´Ø±Ø©ØŒ ÙˆØ¹Ù†Ø¯ Ø§Ù…ØªÙ„Ø§Ø¡ Ø§Ù„Ù…Ø³Ø§Ø­Ø© Ø§Ø¶ØºØ· Â«Ø£Ø±Ø´ÙØ© ÙˆØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ®Ø²ÙŠÙ†Â» Ù„Ø­ÙØ¸ Ø£Ø±Ø´ÙŠÙ Ù…Ø¤Ø±Ø® ÙˆØªÙ†Ø¸ÙŠÙ Ø§Ù„ÙƒØ§Ø´ Ø§Ù„Ù‚Ø¯ÙŠÙ….
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={() => {
                    const file = downloadWindowsDiskBridgeInstaller();
                    showToast(`ØªÙ… ØªÙ†Ø²ÙŠÙ„ (${file}) â€” Ø´ØºÙ‘Ù„Ù‡ Ù…Ø±Ø© ÙˆØ§Ø­Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ù„Ø§Ø¨ Ø£Ùˆ Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ù„Ù„Ø­ÙØ¸ Ø§Ù„Ø¯Ø§Ø¦Ù… ÙÙŠ C:\\Nagah_Local_Storage`, 'success');
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HardDrive className="w-4 h-4" />
                  <span>{laptopStatus?.diskBridgeConnected ? 'ØªØ­Ø¯ÙŠØ« Ø£Ø¯Ø§Ø© Ø§Ù„Ù‡Ø§Ø±Ø¯ (C:\\Nagah_Local_Storage)' : 'ØªØ«Ø¨ÙŠØª Ø§Ù„Ø­ÙØ¸ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ù‡Ø§Ø±Ø¯ (.bat)'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleSelectLocalFolder}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>{laptopStatus?.folderName || 'ØªØ­Ø¯ÙŠØ¯ Ù…Ø¬Ù„Ø¯'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleSaveNowToLaptop}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Ø­ÙØ¸ Ù…Ø­Ù„ÙŠ</span>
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
                  <span>{confirmRestoreLaptop ? 'ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©' : 'Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ù…Ø­Ù„ÙŠØ©'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLaptopBusy}
                  onClick={handleRenewLaptopStorage}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 font-bold text-xs rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isLaptopBusy ? 'animate-spin' : ''}`} />
                  <span>Ø£Ø±Ø´ÙØ© Ø§Ù„ØªØ®Ø²ÙŠÙ†</span>
                </button>
              </div>
            </div>

            {/* SECTION 4: Term Rollover / Archive Wizard */}
            <div className="mt-6 bg-slate-50/70 dark:bg-slate-800/40 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-black text-sm">
                  <FileArchive className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Ø£Ø±Ø´ÙØ© Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ ÙˆØ§Ù„ØªØ±Ø­ÙŠÙ„ Ù„Ù„ØªØ±Ù… Ø§Ù„Ø«Ø§Ù†ÙŠ</span>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-500/30">
                  ÙŠØ­ÙØ¸ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ø£Ø±ØµØ¯Ø© Ø§Ù„Ù…Ø§Ù„ÙŠØ© ÙˆØ§Ù„Ø¯ÙˆØ±Ø§Øª ÙˆØ§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø¯ÙˆÙ† Ù…Ø³Ø§Ø³
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Ù…Ø³Ù…Ù‰ Ø§Ù„Ø£Ø±Ø´ÙŠÙ (Ø§Ù„ÙØµÙ„ Ø§Ù„Ù…Ù†ØªÙ‡ÙŠ):
                    </label>
                    <input
                      type="text"
                      value={archiveTermTitle}
                      onChange={(e) => setArchiveTermTitle(e.target.value)}
                      placeholder="Ù…Ø«Ø§Ù„: Ø§Ù„ØªØ±Ù… Ø§Ù„Ø£ÙˆÙ„ 2026/2027"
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
                      <span>Ø£Ø±Ø´ÙØ© ÙˆØ¥Ø®ÙØ§Ø¡ Ø­Ø¶ÙˆØ± Ø§Ù„ØªØ±Ù… Ø§Ù„Ø£ÙˆÙ„</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={archiveSections.homeworks}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, homeworks: e.target.checked }))}
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                      <span>Ø£Ø±Ø´ÙØ© ÙˆØ¥Ø®ÙØ§Ø¡ ØªØ³Ù„ÙŠÙ…Ø§Øª Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={archiveSections.clearExamResults}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, clearExamResults: e.target.checked }))}
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                      <span>ØªØµÙÙŠØ± Ù†ØªØ§Ø¦Ø¬ Ø§Ù„Ø·Ù„Ø§Ø¨ (Ù…Ø¹ Ø¨Ù‚Ø§Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù„Ù„Ø¯ÙˆØ±Ø§Øª)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-rose-600 dark:text-rose-400">
                      <input
                        type="checkbox"
                        checked={archiveSections.clearExams}
                        onChange={(e) => setArchiveSections(prev => ({ ...prev, clearExams: e.target.checked }))}
                        className="w-4 h-4 accent-rose-500 rounded"
                      />
                      <span>Ø­Ø°Ù Ø¨Ù†Ùƒ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø£ÙŠØ¶Ø§Ù‹ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± ØªØ´ÙÙŠØ± Ø§Ù„Ø£Ø±Ø´ÙŠÙ (AES-256 â€” Ø§Ø®ØªÙŠØ§Ø±ÙŠ Ù„Ø­Ù…Ø§ÙŠØ© Ø§Ù„Ù…Ù„Ù Ø¹Ù†Ø¯ Ø§Ù„ØªÙ†Ø²ÙŠÙ„ Ø£Ùˆ Ø§Ù„Ø±ÙØ¹ Ù„Ù€ Drive):
                    </label>
                    <input
                      type="password"
                      value={archivePassword}
                      onChange={(e) => setArchivePassword(e.target.value)}
                      placeholder="Ø§ØªØ±ÙƒÙ‡ ÙØ§Ø±ØºØ§Ù‹ Ø¨Ø¯ÙˆÙ† ØªØ´ÙÙŠØ± Ø£Ùˆ Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø³Ø±"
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
                      ØªØ±Ø­ÙŠÙ„ ÙˆØ£Ø±Ø´ÙØ© Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ù„Ù„Ø¨Ø¯Ø¡ Ø¨ØªØ±Ù… Ø¬Ø¯ÙŠØ¯
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 space-y-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-amber-200">
                        ØªØ£ÙƒÙŠØ¯ Ù†Ù‚Ù„ Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ±Ù… Ø§Ù„Ø£ÙˆÙ„ Ø¥Ù„Ù‰ Ø£Ø±Ø´ÙŠÙ Â«{archiveTermTitle}Â» Ù…Ø¹ Ø§Ù„Ø¥Ø¨Ù‚Ø§Ø¡ Ø¹Ù„Ù‰ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ø£Ø±ØµØ¯Ø© {!archiveSections.clearExams ? 'ÙˆØ¨Ù†Ùƒ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù„Ù„Ø¯ÙˆØ±Ø§Øª' : ''}ØŸ
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isArchivingTerm}
                          onClick={handleExecuteTermArchive}
                          className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-xs cursor-pointer disabled:opacity-60"
                        >
                          {isArchivingTerm ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø£Ø±Ø´ÙØ©...' : 'Ù†Ø¹Ù…ØŒ ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ø£Ø±Ø´ÙØ©'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowArchiveConfirm(false)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                        >
                          Ø¥Ù„ØºØ§Ø¡
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Saved Term Archives List */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2">
                  <div className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span>Ø§Ù„Ø£Ø±Ø´ÙŠÙØ§Øª Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© ({termArchives.length})</span>
                  </div>
                  {termArchives.length === 0 ? (
                    <p className="text-[11px] text-slate-500 py-4 text-center">Ù„Ø§ ØªÙˆØ¬Ø¯ ÙØµÙˆÙ„ Ø¯Ø±Ø§Ø³ÙŠØ© Ù…Ø¤Ø±Ø´ÙØ© Ø¨Ø¹Ø¯.</p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {termArchives.map((arch) => (
                        <div key={arch.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">{arch.termTitle}</p>
                            <p className="text-[10px] text-slate-500 tabular-nums">
                              {new Date(arch.archivedAt).toLocaleDateString('ar-EG')} Â· Ù†ØªØ§Ø¦Ø¬: {arch.counts?.examResultsCount ?? arch.counts?.examsCount ?? 0} Â· Ø­Ø¶ÙˆØ±: {arch.counts?.attendanceCount ?? arch.counts?.attendance ?? 0} Â· ÙˆØ§Ø¬Ø¨Ø§Øª: {arch.counts?.homeworksCount ?? arch.counts?.homeworkSubmissions ?? 0}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUploadTermArchiveToDrive(arch)}
                              disabled={uploadingArchiveId === arch.id}
                              title="Ø±ÙØ¹ Ø§Ù„Ø£Ø±Ø´ÙŠÙ Ù…Ø¨Ø§Ø´Ø±Ø© Ø¥Ù„Ù‰ Google Drive"
                              className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              <CloudUpload className="w-3 h-3" />
                              <span>{uploadingArchiveId === arch.id ? '...' : 'Drive'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadTermArchiveJson(arch)}
                              title={archivePassword.trim() ? 'ØªÙ†Ø²ÙŠÙ„ Ø£Ø±Ø´ÙŠÙ Ù…Ø´ÙØ± AES-256' : 'ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù Ø§Ù„Ø£Ø±Ø´ÙŠÙ JSON'}
                              className="px-2 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>{archivePassword.trim() ? 'Ù…Ø´ÙØ±' : 'JSON'}</span>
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
                  <span>Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ Ø¹Ù„Ù‰ Google Drive (Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ ÙÙ‚Ø·)</span>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                  settings.driveMasterLinked
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}>
                  {settings.driveMasterLinked
                    ? `Ù…Ø±ØªØ¨Ø· Ø¨Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ (${settings.driveMasterOwnerEmail || settings.driveMasterOwnerName || 'Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ'})`
                    : 'ØºÙŠØ± Ù…Ø±Ø¨ÙˆØ· Ø¨Ø¹Ø¯ â€” ÙŠØ¯ÙŠØ±Ù‡ Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙ‚Ø·'}
                </span>
              </div>

              {isOwnerSuperAdmin ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    ÙŠØ±Ø¨Ø· Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø³Ù… <strong>Ø­Ø³Ø§Ø¨ Google Drive Ø§Ù„Ø®Ø§Øµ Ø¨Ø§Ù„Ù…Ø§Ù„Ùƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙ‚Ø·</strong> Ù„Ø­ÙØ¸ Ø§Ù„Ù†Ø³Ø® Ø§Ù„ÙƒØ§Ù…Ù„Ø© ÙˆØ£Ø±Ø´ÙŠÙ Ø§Ù„ÙØµÙˆÙ„ Ø¨Ø¯ÙˆÙ† Ø·Ù„Ø¨ Ø±Ø¨Ø· Ø£Ùˆ Ø¥Ø²Ø¹Ø§Ø¬ Ù…Ù† Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ù…ÙˆØ¸ÙÙŠÙ† Ø£Ùˆ Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ†.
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
                          ? 'Ù…Ø±Ø¨ÙˆØ· ÙˆÙ†Ø´Ø· âœ“ (ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø±Ø¨Ø·)'
                          : settings.driveMasterLinked
                          ? `Ù…Ø±Ø¨ÙˆØ· (${settings.driveMasterOwnerEmail || 'Ø§Ù„Ù…Ø§Ù„Ùƒ'}) â€” ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„Ø¬Ù„Ø³Ø©`
                          : 'Ø±Ø¨Ø· Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ Ø¨Ù€ Google Drive â˜ï¸'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isSyncingDrive}
                      onClick={handleBackupToGoogleDrive}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      <span>{isSyncingDrive ? 'Ø¬Ø§Ø±Ù Ø§Ù„Ø±ÙØ¹...' : 'Ø±ÙØ¹ Ù†Ø³Ø®Ø© Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø§Ù„Ø¢Ù†'}</span>
                    </button>

                    {(settings.driveMasterLinked || isGoogleConnected) && (
                      <button
                        type="button"
                        onClick={handleDisconnectGoogle}
                        className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø±Ø¨Ø·</span>
                      </button>
                    )}
                  </div>

                  {isGoogleConnected && driveBackups.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1.5">
                      <div className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                        Ø¢Ø®Ø± Ø§Ù„Ù†Ø³Ø® Ø¹Ù„Ù‰ Drive Ø§Ù„Ù…Ø§Ù„Ùƒ ({driveBackups.length}):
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
                              Ø§Ø³ØªØ¹Ø§Ø¯Ø©
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {isLoadingDriveList && (
                    <p className="text-[11px] text-slate-500">Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© Ø¹Ù„Ù‰ Google Drive...</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Ø­Ø³Ø§Ø¨ Google Drive Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ Ù…ÙØ®ØµØµ Ù„ØµØ§Ø­Ø¨ Ø§Ù„Ù…Ù†ØµØ© ÙÙ‚Ø· Ø­ØªÙ‰ Ù„Ø§ ÙŠØªÙ… Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø¹Ù„Ù‰ Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ù…ÙˆØ¸ÙÙŠÙ†. Ø¨ÙŠØ§Ù†Ø§Øª Ø­ØµØµÙƒ ÙˆØ¹Ù…Ù„Ùƒ Ø§Ù„ÙŠÙˆÙ…ÙŠ ØªÙØ­ÙØ¸ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø±ÙƒØ² (Local Disk &amp; Vault) ÙˆÙŠÙ…ÙƒÙ†Ùƒ ØªÙ†Ø²ÙŠÙ„ Ù†Ø³Ø®Ø© JSON Ø£Ùˆ Excel ÙÙŠ Ø£ÙŠ ÙˆÙ‚Øª.
                </p>
              )}
            </div>

            {/* Quick Note */}
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø­ÙÙˆØ¸Ø© Ù…Ø­Ù„ÙŠØ§Ù‹ Ø¨Ø£Ù…Ø§Ù†ØŒ ÙˆØ§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ© Ù…Ù‚ØªØµØ±Ø© Ø¹Ù„Ù‰ Ø§Ù„Ù†Ù‚Ø§Ø· ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ø¬Ø¯Ø¯ ÙˆØ§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª ÙÙ‚Ø·
              </span>
              <span className="font-mono tabular-nums text-purple-600 dark:text-purple-400 font-bold">
                Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…Ø³Ø¬Ù„ÙŠÙ†: {traineesCount} Ø·Ø§Ù„Ø¨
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
                <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">Ø£Ø¯ÙˆØ§Øª Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ ÙˆØ§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ÙŠÙ† Ø§Ù„Ø£Ø°ÙƒÙŠØ§Ø¡ØŒ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø§Øª ÙˆØ¨ÙˆØªØ§Øª Ø§Ù„ØªÙˆØ§ØµÙ„ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹ÙŠ</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openAiModal('manager')}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-md shadow-purple-900/20 transition-all active:scale-95 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>ÙØªØ­ Ù…Ø±ÙƒØ² Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ ðŸª„</span>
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
                  <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">Ø±ÙˆØ§Ø¨Ø· ÙˆØªØ·Ø¨ÙŠÙ‚Ø§Øª Ø¨ÙˆØ§Ø¨Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ£ÙˆÙ„ÙŠØ§Ø¡ Ø§Ù„Ø£Ù…ÙˆØ±</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Ù…Ø´Ø§Ø±ÙƒØ© ÙˆÙ†Ø³Ø® Ø§Ù„Ø±ÙˆØ§Ø¨Ø· Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø© Ù„Ø¨ÙˆØ§Ø¨Ø§Øª Ø£ÙˆÙ„ÙŠØ§Ø¡ Ø§Ù„Ø£Ù…ÙˆØ± ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ø­Ø§Ù„Ø§Øª</p>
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
                      <span className="text-xl">ðŸŽ“</span>
                      Ø±Ø§Ø¨Ø· ÙˆØªØ·Ø¨ÙŠÙ‚ Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…ØªØ¯Ø±Ø¨ ÙˆØ§Ù„Ø·Ø§Ù„Ø¨ (Mobile Web App)
                    </h3>
                    <span className="text-[11px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-500/30 font-bold">
                      Ù…Ø®ØµØµ Ù„Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ†
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ø´Ø§Ø±Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ø±Ø§Ø¨Ø· Ù…Ø¹ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† Ù„Ù„ÙˆØµÙˆÙ„ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ù„Ù„ÙˆØ§Ø¬Ø¨Ø§Øª Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ©ØŒ ØªØ³Ù„ÙŠÙ… Ø§Ù„Ù…Ù‡Ù…Ø§ØªØŒ Ø§Ù„ÙƒØ§Ø±Ù†ÙŠÙ‡ Ø§Ù„Ø±Ù‚Ù…ÙŠØŒ ÙˆÙ†Ù‚Ø§Ø· Ø§Ù„ØªÙÙˆÙ‚ Ø¯ÙˆÙ† Ø§Ù„Ø­Ø§Ø¬Ø© Ù„Ø­Ø³Ø§Ø¨ Ù…Ø³Ø¤ÙˆÙ„.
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
                          showToast('ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ø¨Ù†Ø¬Ø§Ø­! ðŸ“‹', 'success');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <span>Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· ðŸ“‹</span>
                      </button>
                      <a
                        href="/?view=student_portal"
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                      >
                        <span>ÙØªØ­ Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© â†—</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* 2. Parent Portal Card */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span className="text-xl">ðŸ‘¨â€ðŸ‘©â€ðŸ‘§â€ðŸ‘¦</span>
                      Ø±Ø§Ø¨Ø· ÙˆØªØ·Ø¨ÙŠÙ‚ Ø¨ÙˆØ§Ø¨Ø© ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± (Mobile Web App)
                    </h3>
                    <span className="text-[11px] bg-purple-100 dark:bg-indigo-500/20 text-purple-800 dark:text-indigo-300 px-3 py-1 rounded-full border border-purple-200 dark:border-indigo-500/30 font-bold">
                      Ù…Ø®ØµØµ Ù„Ø£ÙˆÙ„ÙŠØ§Ø¡ Ø§Ù„Ø£Ù…ÙˆØ±
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    ÙŠÙ…ÙƒÙ†Ùƒ Ù…Ø´Ø§Ø±ÙƒØ© Ù‡Ø°Ø§ Ø§Ù„Ø±Ø§Ø¨Ø· Ù…Ø¹ Ø£ÙˆÙ„ÙŠØ§Ø¡ Ø§Ù„Ø£Ù…ÙˆØ± Ø¹Ø¨Ø± Ø§Ù„ÙˆØ§ØªØ³Ø§Ø¨ Ø£Ùˆ Ø·Ø¨Ø§Ø¹ØªÙ‡ ÙƒØ±Ù…Ø² Ø§Ø³ØªØ¬Ø§Ø¨Ø© Ø³Ø±ÙŠØ¹ (QR Code) Ù„Ù…ØªØ§Ø¨Ø¹Ø© Ø­Ø¶ÙˆØ± ÙˆØºÙŠØ§Ø¨ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø¨Ù†Ø§Ø¡ ÙˆØ§Ù„ØªÙ†Ù‚Ù„ Ø¨ÙŠÙ†Ù‡Ù… Ø¨Ù†Ù‚Ø±Ø© ÙˆØ§Ø­Ø¯Ø©.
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
                          showToast('ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø¨ÙˆØ§Ø¨Ø© ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± Ø¨Ù†Ø¬Ø§Ø­! ðŸ“‹', 'success');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <span>Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· ðŸ“‹</span>
                      </button>
                      <a
                        href="/?view=parent_portal"
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                      >
                        <span>ÙØªØ­ Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© â†—</span>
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
                    <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ© Ù„Ù„Ù…Ø±ÙƒØ² ÙˆØ£ÙƒÙˆØ§Ø¯ Ø§Ù„Ù…Ø±Ø§Ø­Ù„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ©</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Ø§Ø³Ù… Ø§Ù„Ù…Ø±ÙƒØ²ØŒ Ø§Ù„Ù‡ÙˆØ§ØªÙØŒ Ø§Ù„Ø¹Ù†Ø§ÙˆÙŠÙ†ØŒ ÙˆØ¨Ø§Ø¯Ø¦Ø§Øª Ø£ÙƒÙˆØ§Ø¯ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„ØµÙÙˆÙ</p>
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
                    Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ© Ù„Ù„Ù…Ø±ÙƒØ² (ØªØ¸Ù‡Ø± Ø¹Ù„Ù‰ Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª ÙˆØ§Ù„Ø¥ÙŠØµØ§Ù„Ø§Øª)
                  </h3>

                  {/* Unified Logo & Brand Studio */}
                  <div className="p-4 bg-gradient-to-br from-amber-500/10 via-purple-500/5 to-slate-50 dark:from-amber-950/20 dark:via-purple-950/20 dark:to-slate-900/90 border-2 border-dashed border-amber-400/60 dark:border-amber-500/40 rounded-2xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white dark:bg-slate-950 border-2 border-amber-500/60 p-2 shadow-lg shrink-0 flex items-center justify-center overflow-hidden ring-4 ring-amber-400/20">
                          <img
                            src={settings.logoUrl || '/logo.svg'}
                            alt="Ø´Ø¹Ø§Ø± Ø§Ù„Ù…Ø±ÙƒØ²"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).setAttribute('src', '/logo.svg');
                            }}
                          />
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <ImageIcon className="w-4 h-4 text-amber-500" />
                            <span>Ø§Ù„Ø´Ø¹Ø§Ø± ÙˆØ§Ù„Ù„ÙˆØ¬Ùˆ Ø§Ù„Ø¹Ø§Ù… Ø§Ù„Ù…Ø¹ØªÙ…Ø¯ Ù„Ù„Ù…Ø±ÙƒØ² (Unified Brand Logo)</span>
                          </h4>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 max-w-lg leading-relaxed">
                            Ù‡Ø°Ø§ Ø§Ù„Ø´Ø¹Ø§Ø± Ù‡Ùˆ Ø§Ù„Ù„ÙˆØ¬Ùˆ Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ù…ÙˆØ­Ø¯ Ù„Ø¬Ù…ÙŠØ¹ Ø´Ø§Ø´Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù…ØŒ Ø´Ø§Ø´Ø© ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ØŒ ØªØ±ÙˆÙŠØ³Ø© Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ØŒ Ø´Ù‡Ø§Ø¯Ø§Øª Ø§Ù„ØªÙ‚Ø¯ÙŠØ±ØŒ ÙƒØ±ÙˆØª Ø§Ù„ØªÙ‡Ù†Ø¦Ø©ØŒ ÙˆØ£ÙŠÙ‚ÙˆÙ†Ø© Ø³Ø·Ø­ Ø§Ù„Ù…ÙƒØªØ¨ ÙˆØ§Ù„ØªØ«Ø¨ÙŠØª Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ Ø¹Ù„Ù‰ Cloud ÙˆPWA.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                          <Upload className="w-4 h-4" />
                          <span>Ø±ÙØ¹ Ù„ÙˆØ¬Ùˆ Ø¬Ø¯ÙŠØ¯ (PNG/SVG)</span>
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
                            title="Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø´Ø¹Ø§Ø± Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ø§Ø³Ù… Ø§Ù„Ù…Ø±ÙƒØ² *</label>
                      <input
                        type="text"
                        required
                        value={settings.centerName || ''}
                        onChange={(e) => setSettings({ ...settings, centerName: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ø±Ø³Ù…ÙŠ</label>
                      <input
                        type="text"
                        value={settings.phone || ''}
                        onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <span>ðŸ“± Ø±Ù‚Ù… ÙÙˆØ¯Ø§ÙÙˆÙ† ÙƒØ§Ø´ (ØªØ­ÙˆÙŠÙ„ Ø§Ù„Ù…Ø­ÙØ¸Ø©)</span>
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
                        <span>âš¡ Ø¹Ù†ÙˆØ§Ù† Ø§Ù†Ø³ØªØ§ Ø¨Ø§ÙŠ InstaPay</span>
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
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ</label>
                      <input
                        type="email"
                        value={settings.email || ''}
                        onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ø¶Ø±ÙŠØ¨ÙŠ / Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ</label>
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
                        <span>Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ø³Ø±ÙŠ Ù„Ø¯Ø®ÙˆÙ„ Ù„ÙˆØ­Ø© ØªØ­ÙƒÙ… Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© ÙˆØ§Ù„Ù…Ù†ØµØ© ðŸ”</span>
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
                        <span>Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ø³Ø±ÙŠ Ù„Ø¯Ø®ÙˆÙ„ Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ (Ù…Ø³ØªÙ‚Ù„) ðŸ‘¨â€ðŸ«ðŸ”</span>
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
                        <span>Ø§Ù„Ø±Ù…Ø² Ø§Ù„Ø³Ø±ÙŠ Ù„ÙØªØ­ Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­ (Ù…Ù† Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø³Ø±ÙŠØ©) ðŸ’»ðŸ”</span>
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
                          Ù†Ù‚Ø±Ø§Øª Ø´Ø¹Ø§Ø± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ© Ø§Ù„Ø³Ø±ÙŠØ©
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
                          Ù†Ù‚Ø±Ø§Øª Ø´Ø¹Ø§Ø± Ø§Ù„Ù…Ø¹Ù…Ù„ Ù„Ù„ØªØ«Ø¨ÙŠØª (/lab)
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
                          Ù†Ù‚Ø±Ø§Øª Ø§Ù„Ø´Ø¹Ø§Ø± Ù„ØªÙ†Ø²ÙŠÙ„ ØªØ·Ø¨ÙŠÙ‚Ø§Øª Ø§Ù„ÙˆÙŠÙ†Ø¯ÙˆØ²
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

                    <div className="col-span-1 md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-2">
                      <label className="block text-slate-800 dark:text-slate-100 font-bold text-xs">
                        ðŸŒ Ø¹Ù†ÙˆØ§Ù† IP Ø§Ù„Ø£Ø³Ø§Ø³ÙŠ Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ø³Ù†ØªØ± (Primary Center IP Ù„Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ© Ø§Ù„ØµØ§Ù…ØªØ©)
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
                                showToast(`ØªÙ… ØªØ«Ø¨ÙŠØª Ø§Ù„Ø¢ÙŠ Ø¨ÙŠ Ø§Ù„Ø£Ø³Ø§Ø³ÙŠ Ù„Ù„Ø³Ù†ØªØ±: ${res.primaryCenterIp}`, 'success');
                              }
                            } catch {
                              showToast('ØªØ¹Ø°Ø± Ø§Ù„ØªÙ‚Ø§Ø· Ø§Ù„Ø¢ÙŠ Ø¨ÙŠ Ø§Ù„Ø­Ø§Ù„ÙŠ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹', 'error');
                            }
                          }}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
                        >
                          ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø¢ÙŠ Ø¨ÙŠ Ø§Ù„Ø­Ø§Ù„ÙŠ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Ø¯Ø§Ø®Ù„ Ø´Ø¨ÙƒØ© Ø§Ù„Ø³Ù†ØªØ± (LAN) ÙŠØªÙ… ØªØ´ØºÙŠÙ„ Ø§Ù„Ø­ØµØµ ÙˆØ§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ù…Ø¬Ù…Ø¹Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¨ØµÙØ± Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ù„Ù„Ø³Ø­Ø§Ø¨Ø©Ø› ÙˆØ®Ø§Ø±Ø¬ Ø§Ù„Ø³Ù†ØªØ± ØªØ¸Ù‡Ø± Ø±Ø³Ø§Ù„Ø© Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„ØªØ­Ù…ÙŠÙ„.
                      </p>
                    </div>

                    <div className="col-span-1 md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-4">
                      <div>
                        <label className="block text-slate-800 dark:text-slate-100 font-bold mb-1 flex items-center gap-2">
                          <span>ðŸŒ Ø§Ù„Ø³Ù…Ø§Ø­ Ø¨Ø§Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ Ù„Ù„Ø·Ù„Ø§Ø¨</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            settings.allowOnlineRegistration !== false ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                          }`}>
                            {settings.allowOnlineRegistration !== false ? 'Ù…ÙØªÙˆØ­ ðŸŸ¢' : 'Ù…ØºÙ„Ù‚ (Ø§ÙƒØªÙ…Ù„ Ø§Ù„Ø¹Ø¯Ø¯) ðŸ”´'}
                          </span>
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Ø¹Ù†Ø¯ Ø§Ù„ØªÙØ¹ÙŠÙ„ØŒ ÙŠØ³ØªÙ‚Ø¨Ù„ Ø±Ø§Ø¨Ø· Ø§Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ Ø§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ø¬Ø¯Ø¯ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹. Ø¹Ù†Ø¯ Ø§Ù„ØªØ¹Ø·ÙŠÙ„ (Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„ØªØ³Ø¬ÙŠÙ„)ØŒ ÙŠØªÙ… Ø±ÙØ¶ Ø§Ù„ØªØ³Ø¬ÙŠÙ„Ø§Øª Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© ÙˆØªÙˆØ¬ÙŠÙ‡Ù‡Ù… Ù„Ø±Ø³Ø§Ù„Ø© Ø§Ø¹ØªØ°Ø§Ø± ÙˆØªÙˆØ§ØµÙ„ ÙˆØ§ØªØ³Ø§Ø¨ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.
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
                          <span>ðŸŽ“ Ø§Ù„Ø³Ù…Ø§Ø­ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¨ÙØªØ­ Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…ØªØ¯Ø±Ø¨ Ù…Ù† Ø§Ù„Ù…Ø¹Ù…Ù„</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            settings.allowTrainerStudentPortalInLab === true ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                          }`}>
                            {settings.allowTrainerStudentPortalInLab === true ? 'Ù…ÙØ¹Ù‘Ù„' : 'Ù…ØºÙ„Ù‚ Ø§ÙØªØ±Ø§Ø¶ÙŠØ§Ù‹'}
                          </span>
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Ø¹Ù†Ø¯ Ø§Ù„ØªÙØ¹ÙŠÙ„ ÙÙ‚Ø·ØŒ ÙŠØ¸Ù‡Ø± ÙÙŠ Ø´Ø§Ø´Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ø®ÙŠØ§Ø± Ù„Ù„Ù…Ø¯Ø±Ø¨ Ù„Ø§Ø®ØªÙŠØ§Ø± Ø­Ø³Ø§Ø¨Ù‡ ÙˆØ¥Ø¯Ø®Ø§Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ø³Ø± Ù„ÙØªØ­ Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…ØªØ¯Ø±Ø¨ Ù…Ø¹Ø²ÙˆÙ„Ø© Ø¨Ø¯ÙˆÙ† Ø£ÙŠ ÙˆØµÙˆÙ„ Ù„Ù„Ø¥Ø¯Ø§Ø±Ø©ØŒ Ù…Ø¹ Ø²Ø± Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ù…Ø¹Ù…Ù„.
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
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ø§Ù„Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù„Ù„Ù…Ù‚Ø±</label>
                      <input
                        type="text"
                        value={settings.address || ''}
                        onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-purple-700 dark:text-indigo-300 flex items-center gap-1">
                        <span>ðŸ“… Ø§Ù„Ø¹Ø§Ù… Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø§Ù„Ø­Ø§Ù„ÙŠ</span>
                      </label>
                      <input
                        type="text"
                        placeholder="2026/2027"
                        value={settings.academicYear || ''}
                        onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-slate-700 rounded-xl px-3 py-2 text-purple-900 dark:text-indigo-300 font-mono font-bold focus:border-purple-500 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                        Ø§Ù„Ø¹Ø§Ù… Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø§Ù„ÙØ¹Ù‘Ø§Ù„ Ø­Ø§Ù„ÙŠØ§Ù‹ ÙÙŠ ÙƒØ´ÙˆÙØ§Øª ÙˆØ³Ø¬Ù„Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„ØªØµØ¹ÙŠØ¯
                      </span>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-purple-700 dark:text-purple-300 flex items-center gap-1">
                        <span>Ø¨Ø§Ø¯Ø¦Ø© Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ© (Fallback Prefix)</span>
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
                        Ø§Ù„Ø­Ø±Ù Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ø¹Ù†Ø¯ Ø¹Ø¯Ù… ØªØ·Ø§Ø¨Ù‚ Ø§Ù„ØµÙ (Ù…Ø«Ø§Ù„: A001)
                      </span>
                    </div>
                  </div>

                  {/* Grade Code Prefix Mappings */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                          <span>Ø£Ø­Ø±Ù Ø£ÙƒÙˆØ§Ø¯ Ø§Ù„Ù…Ø±Ø§Ø­Ù„ ÙˆØ§Ù„ØµÙÙˆÙ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ© (Grade Prefix Rules):</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          ÙƒÙ„ ØµÙ Ø¯Ø±Ø§Ø³ÙŠ ÙŠØ¨Ø¯Ø£ Ø¨Ø­Ø±Ù ØªØ³Ù„Ø³Ù„ÙŠ Ù…Ø­Ø¯Ø¯ ÙŠØªØ¨Ø¹Ù‡ Ø±Ù‚Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ (Ù…Ø«Ù„ A001 Ù„Ø±Ø§Ø¨Ø¹ØŒ B001 Ù„Ø®Ø§Ù…Ø³ØŒ C001 Ù„Ø³Ø§Ø¯Ø³ØŒ D001 Ù„Ø£ÙˆÙ„ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ)
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {[
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø±Ø§Ø¨Ø¹', code: 'A', sub: 'ICT4 / 4' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³', code: 'B', sub: 'ICT5 / 5' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø³Ø§Ø¯Ø³', code: 'C', sub: 'ICT6 / 6' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ', code: 'D', sub: 'ICT-P1 / Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ 1' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ', code: 'E', sub: 'ICT-P2 / Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ 2' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ', code: 'F', sub: 'ICT-P3 / Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ 3' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ', code: 'G', sub: 'ICT-S1 / Ø«Ø§Ù†ÙˆÙŠ 1' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ', code: 'H', sub: 'ICT-S2 / Ø«Ø§Ù†ÙˆÙŠ 2' },
                        { name: 'Ø§Ù„ØµÙ Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ', code: 'I', sub: 'ICT-S3 / Ø«Ø§Ù†ÙˆÙŠ 3' }
                      ].map((g) => {
                        const currentVal = (settings.gradePrefixes && settings.gradePrefixes[g.name]) || g.code;
                        return (
                          <div key={g.name} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700/80">
                            <div>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">{g.name}</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{g.sub}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400">Ø§Ù„Ø­Ø±Ù:</span>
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
                    <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">Ø³ÙŠØ§Ø³Ø§Øª Ø§Ù„Ù†Ù‚Ø§Ø· ÙˆØ§Ù„Ù…ÙƒØ§ÙØ¢Øª Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ©</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">ØªØ­Ø¯ÙŠØ¯ Ù†Ù‚Ø§Ø· Ø§Ù„Ø­Ø¶ÙˆØ± Ù„ÙƒÙ„ Ù…Ø­Ø§Ø¶Ø±Ø©ØŒ ÙˆÙ…ÙƒØ§ÙØ¢Øª Ø§Ù„ØªÙƒØ±ÙŠÙ… Ø§Ù„ÙƒØ§Ù…Ù„ Ø¨Ø§Ù„Ø¯ÙˆØ±Ø©</p>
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
                    Ø³ÙŠØ§Ø³Ø§Øª Ø§Ù„Ù†Ù‚Ø§Ø· ÙˆØ§Ù„Ù…ÙƒØ§ÙØ¢Øª Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ©
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ù†Ù‚Ø§Ø· Ø§Ù„Ø­Ø¶ÙˆØ± Ù„ÙƒÙ„ Ù…Ø­Ø§Ø¶Ø±Ø©</label>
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
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ù…ÙƒØ§ÙØ£Ø© Ø§Ù„Ø§Ù„ØªØ²Ø§Ù… Ø§Ù„ÙƒØ§Ù…Ù„ Ø¨Ø§Ù„Ø¯ÙˆØ±Ø©</label>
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
                <span>{isSaving ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...' : 'Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø¹Ø§Ù…Ø©'}</span>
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
                    ØªØ®ØµÙŠØµ Ø£Ù„ÙˆØ§Ù† ÙˆÙ…Ø¸Ù‡Ø± Ø§Ù„Ù…Ù†ØµØ© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ (Theme Studio)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ø§Ø®ØªØ± Ø§Ù„Ù…Ø¸Ù‡Ø± Ø§Ù„Ù„ÙˆÙ†ÙŠ ÙˆØ§Ù„Ø³Ù…Ø© Ø§Ù„ØªÙŠ ØªÙ†Ø§Ø³Ø¨Ùƒ Ù„ÙŠØªÙ… ØªØ·Ø¨ÙŠÙ‚Ù‡Ø§ ÙÙˆØ±Ø§Ù‹ Ø¹Ù„Ù‰ ÙƒØ§Ù…Ù„ Ø§Ù„Ù†Ø¸Ø§Ù… ÙˆÙ‚ÙˆØ§Ø¹Ø¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª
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
                  <span>{themeConfig.isDark ? "Ø§Ù„ØªØ­ÙˆÙŠÙ„ Ù„Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù†Ù‡Ø§Ø±ÙŠ" : "Ø§Ù„ØªØ­ÙˆÙŠÙ„ Ù„Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù„ÙŠÙ„ÙŠ"}</span>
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
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù…ÙØ¹Ù„ Ø­Ø§Ù„ÙŠØ§Ù‹:</span>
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
                Ø§Ø®ØªØ± ÙˆØ¶Ø¹ Ø§Ù„Ø¹Ø±Ø¶ Ø§Ù„Ù…ÙØ¶Ù„ Ù„Ø¯ÙŠÙƒ:
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {AVAILABLE_THEMES.map((t) => {
                  const isSelected = currentThemeId === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setThemeId(t.id);
                        showToast(`ØªÙ… Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­ (${t.name})`, 'success');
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
                          Ù…ÙØ¹Ù„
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
                    ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø¯ÙŠØ³ÙƒØªÙˆØ¨ ÙˆØ§Ù„ÙˆÙŠÙ†Ø¯ÙˆØ² ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ©
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    Windows Desktop
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ø§Ù„ØªØ­ÙƒÙ… ÙÙŠ ÙˆØ¶Ø¹ Ø§Ù„ØªØ´ØºÙŠÙ„ (Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø²Ø¯ÙˆØ¬ LAN + Ø§Ù„Ø³Ø­Ø§Ø¨Ø©)ØŒ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©ØŒ Ø§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª Ø¹Ø¨Ø± GitHubØŒ ÙˆØªØ¹ÙŠÙŠÙ† Ø±Ù…Ø² Ø§Ù„Ø­Ù…Ø§ÙŠØ©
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
                    showToast('Ù†Ø§ÙØ°Ø© Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø¯ÙŠØ³ÙƒØªÙˆØ¨ Ù…ØªØ§Ø­Ø© Ø¹Ù†Ø¯ ØªØ´ØºÙŠÙ„ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ù…Ø«Ø¨Øª Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ (Windows). Ø§Ù„Ø§Ø®ØªØµØ§Ø±: Ctrl + Shift + Alt + S', 'info');
                  }
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>ÙØªØ­ Ù„ÙˆØ­Ø© Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙˆØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ø¯ÙŠØ³ÙƒØªÙˆØ¨</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                âŒ¨ï¸ Ø§Ø®ØªØµØ§Ø± Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹:
              </span>
              <kbd className="font-mono text-[11px] font-bold px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 border border-slate-300 dark:border-slate-600 inline-block" dir="ltr">
                Ctrl + Shift + Alt + S
              </kbd>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                ÙŠÙØªØ­ Ù†Ø§ÙØ°Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù…Ø­Ù…ÙŠØ© ÙÙŠ Ø£ÙŠ ÙˆÙ‚Øª ÙˆÙ…Ù† Ø£ÙŠ Ø´Ø§Ø´Ø© Ø¯Ø§Ø®Ù„ ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø¯ÙŠØ³ÙƒØªÙˆØ¨.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                ðŸ”„ Ø§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ©:
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                ÙŠØªØ­Ù‚Ù‚ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ù…Ù† ÙˆØ¬ÙˆØ¯ ØªØ­Ø¯ÙŠØ« Ø¬Ø¯ÙŠØ¯ Ø¹Ù†Ø¯ Ø§Ù„ØªØ´ØºÙŠÙ„ Ø£Ùˆ Ø¹Ø¨Ø± Ø²Ø± <strong>"Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª"</strong> Ø¯Ø§Ø®Ù„ Ù†Ø§ÙØ°Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                ðŸŒ ÙˆØ¶Ø¹ Ø§Ù„ØªØ´ØºÙŠÙ„ Ø§Ù„Ù…Ø²Ø¯ÙˆØ¬ (LAN + Cloud):
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                ÙŠØ¹Ù…Ù„ Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…Ø­Ù„ÙŠØ§Ù‹ Ø¨Ø£Ù‚ØµÙ‰ Ø³Ø±Ø¹Ø© ÙˆØµÙØ± Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ù„Ù„ÙƒÙˆØªØ©ØŒ Ø¨ÙŠÙ†Ù…Ø§ ØªØªØ²Ø§Ù…Ù† Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ† Ù…Ø¹ Ø§Ù„Ø³Ø­Ø§Ø¨Ø© ÙˆVercel ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹.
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
                <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">Ø¥Ø¯Ø§Ø±Ø© Ø£Ø¯ÙˆØ§Ø± ÙˆØµÙ„Ø§Ø­ÙŠØ§Øª Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ†</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Ø§Ù„ØªØ­ÙƒÙ… ÙÙŠ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„ÙˆØµÙˆÙ„ Ù„ØµÙØ­Ø§Øª ÙˆØ®Ø¯Ù…Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ù„ÙƒÙ„ Ø¯ÙˆØ± ÙˆØ¸ÙŠÙÙŠ</p>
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
              Ø¥Ø¯Ø§Ø±Ø© Ø£Ø¯ÙˆØ§Ø± Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ† ÙˆØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„ØµÙØ­Ø§Øª ÙˆØ§Ù„Ø®Ø¯Ù…Ø§Øª
            </h3>
            <button
              type="button"
              onClick={handleAddCustomRole}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-black shadow-md shadow-purple-900/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span>Ø¥Ø¶Ø§ÙØ© Ø¯ÙˆØ± Ù…Ø®ØµØµ Ø¬Ø¯ÙŠØ¯</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            ØªØªÙŠØ­ Ù„Ùƒ Ù‡Ø°Ù‡ Ø§Ù„Ù„ÙˆØ­Ø© ÙƒÙ…Ø¯ÙŠØ± Ø¹Ø§Ù… Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„ØªØ­ÙƒÙ… ÙÙŠ Ø§Ù„Ù…Ø³Ù…ÙŠØ§Øª Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© Ù„Ù„Ø£Ø¯ÙˆØ§Ø±ØŒ ÙˆØªØ¹Ø¯ÙŠÙ„ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„ÙˆØµÙˆÙ„ Ù„ØµÙØ­Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ù…Ø®ØªÙ„ÙØ©ØŒ Ø£Ùˆ Ø¥Ø¶Ø§ÙØ© Ø£Ø¯ÙˆØ§Ø± Ø¬Ø¯ÙŠØ¯Ø© ØªÙ…Ø§Ù…Ø§Ù‹.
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
                      placeholder="Ø§Ø³Ù… Ø§Ù„Ø¯ÙˆØ± (Ù…Ø«Ø§Ù„: Ù…Ù†Ø³Ù‚ Ø®Ø§Ø±Ø¬ÙŠ)..."
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    {roleItem.isSystem ? (
                      <span className="text-[9px] bg-purple-100 dark:bg-amber-500/10 border border-purple-200 dark:border-amber-500/20 text-purple-800 dark:text-amber-400 font-bold px-2 py-0.5 rounded-md">
                        Ø¯ÙˆØ± Ù…Ø­Ù…ÙŠ Ø¨Ø§Ù„Ù†Ø¸Ø§Ù…
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(roleItem.id)}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 flex items-center gap-1 font-bold bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-500/20 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Ø­Ø°Ù Ø§Ù„Ø¯ÙˆØ±</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">ÙˆØµÙ Ø§Ù„Ø¯ÙˆØ±</label>
                  <input
                    type="text"
                    value={roleItem.description}
                    onChange={(e) => handleUpdateRoleField(index, 'description', e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-300 text-xs focus:border-purple-500 focus:outline-none"
                    placeholder="Ø§ÙƒØªØ¨ ÙˆØµÙØ§Ù‹ Ù…Ø®ØªØµØ±Ø§Ù‹ Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª ÙˆÙ…Ø³Ø¤ÙˆÙ„ÙŠØ§Øª Ù‡Ø°Ø§ Ø§Ù„Ø¯ÙˆØ±..."
                  />
                </div>

                {/* Permissions Checkboxes Grid */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-300 block">Ø§Ù„ØµÙØ­Ø§Øª Ø§Ù„Ù…ØµØ±Ø­ Ø¨Ø¯Ø®ÙˆÙ„Ù‡Ø§ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø¯ÙˆØ±:</span>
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
            <span>{isSaving ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...' : 'Ø­ÙØ¸ Ù…ØµÙÙˆÙØ© Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª'}</span>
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
              <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">Ø¥Ø¯Ø§Ø±Ø© Ø­Ø³Ø§Ø¨Ø§Øª Ù…Ø³ØªØ®Ø¯Ù…ÙŠ ÙˆÙ…ÙˆØ¸ÙÙŠ Ø§Ù„Ù†Ø¸Ø§Ù…</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Ø¥Ø¶Ø§ÙØ© ÙˆØªØ¹Ø¯ÙŠÙ„ Ø­Ø³Ø§Ø¨Ø§Øª Ù…ÙˆØ¸ÙÙŠ Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ØŒ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø¹Ø§Ù…Ø© ÙˆØ§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ†</p>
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
            Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ† ÙˆØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„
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
            <span>Ø¥Ø¶Ø§ÙØ© Ù…Ø³ØªØ®Ø¯Ù… Ø¬Ø¯ÙŠØ¯</span>
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-purple-50/70 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs">
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700">Ø§Ù„Ø§Ø³Ù…</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700">Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… (Ø§Ù„Ø¯Ø®ÙˆÙ„)</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700">Ø§Ù„Ø¯ÙˆØ± ÙˆØ§Ù„ØµÙ„Ø§Ø­ÙŠØ©</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-700 text-left">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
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
                        ØªØ¹Ø¯ÙŠÙ„
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 bg-rose-50 dark:bg-rose-500/10 px-3 py-1 rounded border border-rose-200 dark:border-transparent transition-colors font-bold"
                      >
                        Ø­Ø°Ù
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
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">{isCreatingUser ? 'Ø¥Ø¶Ø§ÙØ© Ù…Ø³ØªØ®Ø¯Ù… Ø¬Ø¯ÙŠØ¯' : 'ØªØ¹Ø¯ÙŠÙ„ Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…'}</h3>
            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">Ø§Ù„Ø§Ø³Ù… Ø§Ù„ÙƒØ§Ù…Ù„</label>
                <input
                  type="text"
                  required
                  value={editingUser.fullName}
                  onChange={e => setEditingUser({ ...editingUser, fullName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… (Ù„Ù„Ø¯Ø®ÙˆÙ„)</label>
                <input
                  type="text"
                  required
                  value={editingUser.username}
                  onChange={e => setEditingUser({ ...editingUser, username: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">{isCreatingUser ? 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±' : 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± (Ø§ØªØ±ÙƒÙ‡Ø§ ÙØ§Ø±ØºØ© Ù„Ø¹Ø¯Ù… Ø§Ù„ØªØºÙŠÙŠØ±)'}</label>
                <input
                  type="password"
                  required={isCreatingUser}
                  value={editingUser.password || ''}
                  onChange={e => setEditingUser({ ...editingUser, password: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-xs mb-1">Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ© / Ø§Ù„Ø¯ÙˆØ±</label>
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
                  Ø¥Ù„ØºØ§Ø¡
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-sm font-bold shadow-md shadow-purple-900/20"
                >
                  {isCreatingUser ? 'Ø¥Ù†Ø´Ø§Ø¡ Ø­Ø³Ø§Ø¨' : 'Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª'}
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
              <h3 className="font-black text-xs sm:text-sm text-rose-700 dark:text-rose-300">Ù…Ù†Ø·Ù‚Ø© Ø§Ù„Ø®Ø·Ø±: ØªØµÙÙŠØ± Ø£Ù‚Ø³Ø§Ù… Ø§Ù„Ù†Ø¸Ø§Ù… ÙˆØ¶Ø¨Ø· Ø§Ù„Ù…ØµÙ†Ø¹</h3>
              <p className="text-[11px] text-slate-500 dark:text-rose-400/80 mt-0.5">ØªÙØ±ÙŠØº ÙˆØ­Ø°Ù Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ†ØŒ Ø§Ù„Ø­Ø³Ø§Ø¨Ø§ØªØŒ Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„ØºÙŠØ§Ø¨ Ø£Ùˆ Ø¶Ø¨Ø· Ø§Ù„Ù…ØµÙ†Ø¹ (Ø®Ø§Øµ Ø¨Ø§Ù„Ù…Ø¯ÙŠØ±)</p>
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
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-200">ØªØµÙÙŠØ± ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ø§Ù„Ù†Ø¸Ø§Ù… (Ù…Ù‚ÙŠØ¯)</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
                  Ø®Ø§ØµÙŠØ© ØªØµÙÙŠØ± ÙˆØ­Ø°Ù Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ù…Ù‚ÙŠØ¯Ø© ÙˆÙ…ØªØ§Ø­Ø© Ø­ØµØ±ÙŠØ§Ù‹ Ù„Ø­Ø³Ø§Ø¨Ø§Øª <span className="text-purple-700 dark:text-amber-400 font-bold">Ø§Ù„Ù…Ø¯ÙŠØ± Ø§Ù„Ø¹Ø§Ù… (Super Admin)</span> Ø£Ùˆ Ù…Ø¯ÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù… Ù„Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ø£Ù…Ø§Ù† ÙˆØ³Ø±ÙŠØ© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† ÙˆØ§Ù„Ø®Ø²ÙŠÙ†Ø©.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-rose-100 dark:border-rose-500/30">
            <h3 className="font-bold text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              ØªØµÙÙŠØ± ÙˆØ¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ù†Ø¸Ø§Ù… (ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ù…Ø¯ÙŠØ± Ø§Ù„Ø¹Ø§Ù… ÙÙ‚Ø·)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAllReset(true)}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-all"
              >
                ØªØ­Ø¯ÙŠØ¯ Ø§Ù„ÙƒÙ„
              </button>
              <button
                type="button"
                onClick={() => handleSelectAllReset(false)}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg transition-all"
              >
                Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ØªØ­Ø¯ÙŠØ¯
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            ÙŠÙ…ÙƒÙ†Ùƒ ØªØµÙÙŠØ± Ø£Ù‚Ø³Ø§Ù… Ù…Ø­Ø¯Ø¯Ø© Ø¨Ø´ÙƒÙ„ Ù…Ø®ØµØµ Ø£Ùˆ ØªØµÙÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù… Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ø§Ù„Ù…ØµÙ†Ø¹ (ØªÙØ±ÙŠØº Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ù…Ø¹ Ø¥Ø¨Ù‚Ø§Ø¡ Ø§Ù„Ù‡ÙŠÙƒÙ„ Ø§Ù„Ø£Ø³Ø§Ø³ÙŠ ÙˆØ§Ù„ÙØ±ÙˆØ¹).
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.trainees}
                onChange={e => setResetOptions({ ...resetOptions, trainees: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† ÙˆØ§Ù„Ø§Ø´ØªØ±Ø§ÙƒØ§Øª</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.payments}
                onChange={e => setResetOptions({ ...resetOptions, payments: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø³Ù†Ø¯Ø§Øª Ø§Ù„Ù‚Ø¨Ø¶ ÙˆØ§Ù„Ø®Ø²ÙŠÙ†Ø©</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.expenses}
                onChange={e => setResetOptions({ ...resetOptions, expenses: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.trainers}
                onChange={e => setResetOptions({ ...resetOptions, trainers: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ† ÙˆØ§Ù„ØªØ³ÙˆÙŠØ§Øª</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.courses}
                onChange={e => setResetOptions({ ...resetOptions, courses: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø§Ù„Ø¯ÙˆØ±Ø§Øª ÙˆØ§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.attendance}
                onChange={e => setResetOptions({ ...resetOptions, attendance: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„ØºÙŠØ§Ø¨</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.exams}
                onChange={e => setResetOptions({ ...resetOptions, exams: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª ÙˆØ§Ù„Ù†ØªØ§Ø¦Ø¬</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.screenshotsArchive}
                onChange={e => setResetOptions({ ...resetOptions, screenshotsArchive: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø£Ø±Ø´ÙŠÙ Ù„Ù‚Ø·Ø§Øª Ø§Ù„Ø´Ø§Ø´Ø©</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.auditLogs}
                onChange={e => setResetOptions({ ...resetOptions, auditLogs: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª (Audit)</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs cursor-pointer hover:bg-rose-50/50 dark:hover:bg-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={resetOptions.treasuryNet}
                onChange={e => setResetOptions({ ...resetOptions, treasuryNet: e.target.checked, fullReset: false })}
                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">ØªØµÙÙŠØ± Ø§Ù„Ø®Ø²ÙŠÙ†Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„</span>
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
                <span>ØªØµÙÙŠØ± Ø§Ù„Ø£Ù‚Ø³Ø§Ù… Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenResetModal(true)}
                disabled={isResetting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white font-bold text-xs shadow-md border border-red-500/50 transition-all"
              >
                <AlertTriangle className="w-4 h-4 text-amber-300" />
                <span>ðŸ”¥ ØªØµÙÙŠØ± ÙˆØ¶Ø¨Ø· Ø§Ù„Ù…ØµÙ†Ø¹ Ø§Ù„ÙƒØ§Ù…Ù„</span>
              </button>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              * Ø³ÙŠØªÙ… Ø·Ù„Ø¨ ØªØ£ÙƒÙŠØ¯ Ø¥Ø¶Ø§ÙÙŠ Ù‚Ø¨Ù„ ØªÙ†ÙÙŠØ° Ø£ÙŠ Ø­Ø°Ù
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
                    {isFullResetTarget ? 'ØªØ£ÙƒÙŠØ¯ ØªØµÙÙŠØ± ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ø§Ù„Ù…ØµÙ†Ø¹ Ø§Ù„ÙƒØ§Ù…Ù„Ø©' : 'ØªØ£ÙƒÙŠØ¯ ØªØµÙÙŠØ± Ø§Ù„Ø£Ù‚Ø³Ø§Ù… Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©'}
                  </h3>
                  <p className="text-xs text-rose-600 dark:text-rose-300 font-bold mt-0.5">
                    Ø¥Ø¬Ø±Ø§Ø¡ Ø¥Ø¯Ø§Ø±ÙŠ Ø­Ø³Ø§Ø³ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù„ØªØ±Ø§Ø¬Ø¹ Ø¹Ù†Ù‡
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
                  âš ï¸ Ø³ÙŠØªÙ… Ø­Ø°Ù ÙˆØªÙØ±ÙŠØº ÙƒØ§ÙØ© Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ†ØŒ Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ†ØŒ Ø§Ù„Ø¯ÙˆØ±Ø§ØªØŒ Ø§Ù„Ø­Ø³Ø§Ø¨Ø§ØªØŒ Ø§Ù„Ø®Ø²ÙŠÙ†Ø©ØŒ Ø§Ù„Ø­Ø¶ÙˆØ±ØŒ ÙˆØ§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù†Ø¸Ø§Ù… Ù„Ø­Ø§Ù„ØªÙ‡ Ø§Ù„Ø£ÙˆÙ„ÙŠØ© Ø§Ù„Ù†Ø¸ÙŠÙØ©.
                </p>
              ) : (
                <>
                  <p className="text-slate-900 dark:text-slate-300 font-bold mb-2">Ø§Ù„Ø£Ù‚Ø³Ø§Ù… Ø§Ù„ØªÙŠ Ø³ÙŠØªÙ… ØªØµÙÙŠØ±Ù‡Ø§ Ø§Ù„Ø¢Ù†:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {resetOptions.trainees && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙˆÙ† ÙˆØ§Ù„Ø§Ø´ØªØ±Ø§ÙƒØ§Øª</span>}
                    {resetOptions.payments && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª ÙˆØ§Ù„Ø®Ø²ÙŠÙ†Ø©</span>}
                    {resetOptions.expenses && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª</span>}
                    {resetOptions.trainers && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ù…Ø¯Ø±Ø¨ÙˆÙ† ÙˆØ§Ù„ØªØ³ÙˆÙŠØ§Øª</span>}
                    {resetOptions.courses && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ø¯ÙˆØ±Ø§Øª ÙˆØ§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª</span>}
                    {resetOptions.attendance && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ±</span>}
                    {resetOptions.exams && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª ÙˆØ§Ù„Ù†ØªØ§Ø¦Ø¬</span>}
                    {resetOptions.screenshotsArchive && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø£Ø±Ø´ÙŠÙ Ø§Ù„Ø´Ø§Ø´Ø§Øª</span>}
                    {resetOptions.treasuryNet && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø§Ù„Ø®Ø²ÙŠÙ†Ø© ÙˆØµØ§ÙÙŠ Ø§Ù„Ø£Ø±Ø¨Ø§Ø­</span>}
                    {resetOptions.auditLogs && <span className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-600/40 text-rose-800 dark:text-rose-300 rounded-md font-bold">Ø³Ø¬Ù„ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª</span>}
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
                Ø¥Ù„ØºØ§Ø¡ ÙˆØ§Ù„ØªØ±Ø§Ø¬Ø¹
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
                    <span>Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØµÙÙŠØ± ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø§Ù„ØªÙ‡ÙŠØ¦Ø©...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Ù†Ø¹Ù…ØŒ Ù…ØªØ£ÙƒØ¯ ÙˆØ£Ø±ØºØ¨ ÙÙŠ ØªÙ†ÙÙŠØ° Ø§Ù„ØªØµÙÙŠØ± Ø§Ù„Ø¢Ù†</span>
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
