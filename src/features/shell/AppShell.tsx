import React, { useState, useEffect } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { NAVIGATION_ITEMS } from '../../core/constants/navigation';
import { UserRole, BranchId } from '../../types/identity';
import { CommandPaletteModal } from '../../components/CommandPaletteModal';
import { NotificationCenterDrawer } from '../../components/NotificationCenterDrawer';
import { SyncCenterModal } from '../../components/SyncCenterModal';
import { PlatformGuideModal } from '../../components/PlatformGuideModal';
import { ThemeSettingsModal } from '../../components/ThemeSettingsModal';
import { AccessibilityToolbar } from '../../components/AccessibilityToolbar';
import { FloatingStudioToolbar } from '../../components/FloatingStudioToolbar';
import { SystemLinksModal } from '../../components/SystemLinksModal';
import { SystemHealthModal } from '../../components/SystemHealthModal';
import { InstallAppModal } from '../../components/InstallAppModal';
import { BackupAndExportModal } from '../../components/BackupAndExportModal';
import { useLanguage } from '../../core/i18n/LanguageContext';

interface AppShellProps {
  activeModuleId: string;
  onSelectModule: (id: string) => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  currentBranch: BranchId | 'ALL';
  onChangeBranch: (branch: BranchId | 'ALL') => void;
  onLogout?: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeModuleId,
  onSelectModule,
  currentRole,
  onChangeRole,
  currentBranch,
  onChangeBranch,
  onLogout,
  children,
}) => {
  const { isRTL, dir, t } = useLanguage();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('nagah_sidebar_collapsed') === 'true';
  });
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSyncCenterOpen, setIsSyncCenterOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
  const [isSystemLinksOpen, setIsSystemLinksOpen] = useState(false);
  const [isSystemHealthOpen, setIsSystemHealthOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isBackupExportOpen, setIsBackupExportOpen] = useState(false);

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('nagah_sidebar_collapsed', String(next));
      return next;
    });
  };

  const currentModule = NAVIGATION_ITEMS.find((m) => m.id === activeModuleId);
  const activeModuleTitle = currentModule
    ? (isRTL ? (currentModule.shortTitleArabic || currentModule.titleArabic) : (currentModule.shortTitleEnglish || currentModule.titleEnglish))
    : t('nav.dashboard', 'لوحة التحكم');

  // Global Ctrl+K & Install event listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    const handleOpenInstall = () => setIsInstallModalOpen(true);
    const handleOpenBackup = () => setIsBackupExportOpen(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('OPEN_INSTALL_MODAL', handleOpenInstall);
    window.addEventListener('OPEN_BACKUP_EXPORT_MODAL', handleOpenBackup);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('OPEN_INSTALL_MODAL', handleOpenInstall);
      window.removeEventListener('OPEN_BACKUP_EXPORT_MODAL', handleOpenBackup);
    };
  }, []);

  const contentMarginClass = isRTL
    ? (isSidebarCollapsed ? 'lg:mr-16' : 'lg:mr-60')
    : (isSidebarCollapsed ? 'lg:ml-16' : 'lg:ml-60');

  return (
    <div
      className="min-h-screen bg-[#1b2434] text-slate-100 flex flex-col font-sans selection:bg-amber-500/20 selection:text-amber-300 relative overflow-hidden transition-colors duration-200"
      dir={dir}
    >
      {/* Dynamic Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-50 dark:opacity-100">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-500/5 dark:bg-indigo-600/10 blur-[120px]" />
        <div className="absolute top-[20%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-cyan-500/5 dark:bg-cyan-600/10 blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[20%] w-[60vw] h-[60vw] rounded-full bg-purple-500/5 dark:bg-purple-600/10 blur-[150px]" />
      </div>

      <div className="flex-1 flex min-w-0 relative z-10">
        {/* Sidebar Navigation */}
        <Sidebar
          activeModuleId={activeModuleId}
          onSelectModule={(id) => {
            onSelectModule(id);
            setMobileSidebarOpen(false);
          }}
          isOpenMobile={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />

        {/* Main Content Area */}
        <div
          className={`flex-1 flex flex-col min-w-0 pb-20 lg:pb-0 transition-all duration-200 ${contentMarginClass}`}
        >
          <Header
            onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            activeModuleTitle={activeModuleTitle}
            currentRole={currentRole}
            onChangeRole={onChangeRole}
            currentBranch={currentBranch}
            onChangeBranch={onChangeBranch}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onOpenNotifications={() => setIsNotificationsOpen(true)}
            onOpenSyncCenter={() => setIsSyncCenterOpen(true)}
            onNavigateToProjector={() => onSelectModule('projector-mode')}
            onOpenGuide={() => setIsGuideOpen(true)}
            onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
            onOpenSystemLinks={() => setIsSystemLinksOpen(true)}
            onOpenSystemHealth={() => setIsSystemHealthOpen(true)}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onOpenBackupExport={() => setIsBackupExportOpen(true)}
            onLogout={onLogout}
          />

          <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-[1550px] w-full mx-auto transition-all">
            {children}
          </main>

          {/* Clean Executive Cohesive Footer */}
          <footer className="py-3.5 px-6 border-t border-[#364761] text-xs text-slate-300 bg-[#233045] shadow-xs transition-colors">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="font-bold text-slate-200">
                {t('brand.copyright', 'النجاح للتدريب والاستشارات (Nagah) © جميع الحقوق محفوظة')}
              </span>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span>{t('branch.nagah', 'فرع النجاح')}</span>
                <span>•</span>
                <span>{t('branch.badr', 'فرع بدر')}</span>
                <span>•</span>
                <span className="text-amber-400 font-black">Nagah Ecosystem</span>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile-first Facebook style navigation */}
      <MobileNav
        activeModuleId={activeModuleId}
        onSelectModule={(id) => onSelectModule(id)}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onLogout={onLogout}
      />

      {/* Floating Accessibility Controls */}
      <AccessibilityToolbar />

      {/* Floating Trainer Studio Interactive Toolbar */}
      <FloatingStudioToolbar />

      {/* Modals and Drawers */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={(id) => {
          onSelectModule(id);
          setIsCommandPaletteOpen(false);
        }}
      />

      <NotificationCenterDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onNavigate={(id) => {
          onSelectModule(id);
          setIsNotificationsOpen(false);
        }}
      />

      <SyncCenterModal
        isOpen={isSyncCenterOpen}
        onClose={() => setIsSyncCenterOpen(false)}
      />

      <PlatformGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        currentActiveTab={activeModuleId}
      />

      <ThemeSettingsModal
        isOpen={isThemeSettingsOpen}
        onClose={() => setIsThemeSettingsOpen(false)}
      />

      <SystemLinksModal
        isOpen={isSystemLinksOpen}
        onClose={() => setIsSystemLinksOpen(false)}
      />

      <SystemHealthModal
        isOpen={isSystemHealthOpen}
        onClose={() => setIsSystemHealthOpen(false)}
      />

      <InstallAppModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      <BackupAndExportModal
        isOpen={isBackupExportOpen}
        onClose={() => setIsBackupExportOpen(false)}
      />
    </div>
  );
};
