import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  isExplicitlySignedOut,
  isTrustedOwnerDeviceSync,
  purgeLegacyUntrustedOwnerFlags,
  verifyTrustedOwnerDeviceLive
} from './utils/trustedOwnerDevice';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CenterProvider, useCenter } from './context/CenterContext';

// Global Overlays & Guards
import { ToastContainer } from './components/ToastContainer';
import { AudioAutoplayUnlockBanner } from './components/AudioAutoplayUnlockBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalAccessGuard } from './components/PortalAccessGuard';
import { attachVaultWindowLifecycle } from './services/localCourseVaultService';
import {
  getLockedPwaScope,
  resolvePwaScopeFromTab,
  syncManifestLinkForScope,
  getCanonicalPathForScope
} from './utils/pwaContext';
import { getExternalCloudBaseUrl } from './config/platformLinks';

import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileAppNavigation } from './components/MobileAppNavigation';

// Resilient Lazy Import Helper with In-Place Multi-Step Retry
const lazyWithRetry = <T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>
) =>
  lazy(async () => {
    const delays = [0, 500, 1400, 2800];
    let lastError: unknown;
    for (let i = 0; i < delays.length; i++) {
      if (delays[i] > 0) {
        await new Promise((r) => setTimeout(r, delays[i]));
      }
      try {
        const component = await importFn();
        try { sessionStorage.removeItem('retry_lazy_refresh'); } catch {}
        return component;
      } catch (err) {
        lastError = err;
      }
    }
    console.warn('[LazyRetry] Dynamic module fetch failed after retries:', lastError);
    try {
      const lastReload = Number(sessionStorage.getItem('retry_lazy_refresh_ts') || '0');
      if (Date.now() - lastReload > 30000) {
        sessionStorage.setItem('retry_lazy_refresh_ts', String(Date.now()));
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
    } catch {}
    throw lastError;
  });

// Lazy Loaded Views & Global Overlays (ultra-fast first paint on mobile 4G)
const LoginView = lazyWithRetry(() => import('./views/LoginView').then(m => ({ default: m.LoginView })));
const DashboardView = lazyWithRetry(() => import('./views/DashboardView').then(m => ({ default: m.DashboardView })));
const PwaUpdateToast = lazyWithRetry(() => import('./components/PwaUpdateToast').then(m => ({ default: m.PwaUpdateToast })));
const LocalVaultConsentModal = lazyWithRetry(() => import('./components/LocalVaultConsentModal').then(m => ({ default: m.LocalVaultConsentModal })));
const RemoteUpdatePromptBanner = lazyWithRetry(() => import('./components/RemoteUpdatePromptBanner').then(m => ({ default: m.RemoteUpdatePromptBanner })));
const ModalAutoFitController = lazyWithRetry(() => import('./components/ModalAutoFitController').then(m => ({ default: m.ModalAutoFitController })));
const IdleSleepWatcher = lazyWithRetry(() => import('./components/IdleSleepWatcher').then(m => ({ default: m.IdleSleepWatcher })));
const AutoLocalBackupWatcher = lazyWithRetry(() => import('./components/AutoLocalBackupWatcher').then(m => ({ default: m.AutoLocalBackupWatcher })));
const PrintModal = lazyWithRetry(() => import('./components/PrintModal').then(m => ({ default: m.PrintModal || m.default })));
const GlobalSearchModal = lazyWithRetry(() => import('./components/GlobalSearchModal').then(m => ({ default: m.GlobalSearchModal || m.default })));
const AiAssistantsModal = lazyWithRetry(() => import('./components/AiAssistantsModal').then(m => ({ default: m.AiAssistantsModal || m.default })));
const FloatingTeachingToolsOverlay = lazyWithRetry(() => import('./components/FloatingTeachingToolsOverlay').then(m => ({ default: m.FloatingTeachingToolsOverlay })));
const PublicExcellenceWall = lazyWithRetry(() => import('./components/PublicExcellenceWall').then(m => ({ default: m.PublicExcellenceWall })));

// Code-Split Dynamic Views (Lazy Loaded on demand to make initial bundle feather-light)
const TrainersView = lazyWithRetry(() => import('./views/TrainersView').then(m => ({ default: m.TrainersView })));
const TraineesView = lazyWithRetry(() => import('./views/TraineesView').then(m => ({ default: m.TraineesView })));
const ProgramsView = lazyWithRetry(() => import('./views/ProgramsView').then(m => ({ default: m.ProgramsView })));
const CoursesView = lazyWithRetry(() => import('./views/CoursesView').then(m => ({ default: m.CoursesView })));
const GroupsView = lazyWithRetry(() => import('./views/GroupsView').then(m => ({ default: m.GroupsView })));
const LabScheduleView = lazyWithRetry(() => import('./views/LabScheduleView').then(m => ({ default: m.LabScheduleView })));
const FinanceView = lazyWithRetry(() => import('./views/FinanceView').then(m => ({ default: m.FinanceView })));
const PointsView = lazyWithRetry(() => import('./views/PointsView').then(m => ({ default: m.PointsView })));
const ExamsView = lazyWithRetry(() => import('./views/ExamsView').then(m => ({ default: m.ExamsView })));
const HomeworksView = lazyWithRetry(() => import('./views/HomeworksView').then(m => ({ default: m.HomeworksView })));
const InteractiveSessionsView = lazyWithRetry(() => import('./views/InteractiveSessionsView').then(m => ({ default: m.InteractiveSessionsView })));
const NagahHootPlayerArena = lazyWithRetry(() => import('./components/kahoot/NagahHootPlayerArena').then(m => ({ default: m.NagahHootPlayerArena })));
const MessagesView = lazyWithRetry(() => import('./views/MessagesView').then(m => ({ default: m.MessagesView })));
const ReportsView = lazyWithRetry(() => import('./views/ReportsView').then(m => ({ default: m.ReportsView })));
const CertificatesView = lazyWithRetry(() => import('./views/CertificatesView').then(m => ({ default: m.CertificatesView })));
const BranchesView = lazyWithRetry(() => import('./views/BranchesView').then(m => ({ default: m.BranchesView })));
const NagahAiDeveloperView = lazyWithRetry(() => import('./views/NagahAiDeveloperView').then(m => ({ default: m.NagahAiDeveloperView })));
const AuditLogsView = lazyWithRetry(() => import('./views/AuditLogsView').then(m => ({ default: m.AuditLogsView })));
const SettingsView = lazyWithRetry(() => import('./views/SettingsView').then(m => ({ default: m.SettingsView })));

// Lazy Loaded Standalone Public Views & Portals
const StudentKioskView = lazyWithRetry(() => import('./views/StudentKioskView').then(m => ({ default: m.StudentKioskView })));
const PublicHomeView = lazyWithRetry(() => import('./views/PublicHomeView').then(m => ({ default: m.PublicHomeView })));
const PublicRegistrationView = lazyWithRetry(() => import('./views/PublicRegistrationView').then(m => ({ default: m.PublicRegistrationView })));
const PublicTrainerRegistrationView = lazyWithRetry(() => import('./views/PublicTrainerRegistrationView').then(m => ({ default: m.PublicTrainerRegistrationView })));
const PublicStudentPortalView = lazyWithRetry(() => import('./views/PublicStudentPortalView').then(m => ({ default: m.PublicStudentPortalView })));
const PublicParentPortalView = lazyWithRetry(() => import('./views/PublicParentPortalView').then(m => ({ default: m.PublicParentPortalView })));
const PublicTrainerPortalView = lazyWithRetry(() => import('./views/PublicTrainerPortalView').then(m => ({ default: m.PublicTrainerPortalView })));
const PublicInteractiveExamView = lazyWithRetry(() => import('./views/PublicInteractiveExamView').then(m => ({ default: m.PublicInteractiveExamView })));
const PublicVerificationView = lazyWithRetry(() => import('./views/PublicVerificationView').then(m => ({ default: m.PublicVerificationView })));

import { hasPermission } from './utils/permissions';
import { ShieldAlert, LayoutDashboard, Loader2 } from 'lucide-react';

const ViewLoadingFallback = () => (
  <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-white via-slate-50/40 to-amber-50/35 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 text-slate-700 dark:text-slate-200 transition-colors animate-fadeIn">
    <div className="flex flex-col items-center gap-3 px-7 py-6 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-lg backdrop-blur-md">
      <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
      </div>
      <span className="text-sm font-black text-slate-800 dark:text-slate-100">جارٍ تجهيز الشاشة والبيانات...</span>
      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">النجاح للتدريب والاستشارات</span>
    </div>
  </div>
);

const AccessDeniedView: React.FC<{ tabId: string; onGoHome: () => void }> = ({ tabId, onGoHome }) => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
      <div className="w-20 h-20 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-rose-500 flex items-center justify-center mb-5 shadow-xl shadow-rose-950/20 animate-bounce">
        <ShieldAlert className="w-10 h-10" />
      </div>
      <h2 className="text-2xl font-black text-slate-100 mb-2">غير مصرح بالوصول لهذا القسم</h2>
      <p className="text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
        عذراً، حسابك لا يمتلك الصلاحية الكافية للوصول إلى هذا القسم (<span className="text-amber-400 font-bold">{tabId}</span>). يرجى التواصل مع المدير العام لتعديل صلاحيات دورك.
      </p>
      <button
        onClick={onGoHome}
        className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer"
      >
        <LayoutDashboard className="w-4 h-4" />
        العودة إلى لوحة التحكم
      </button>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { isAiModalOpen, setIsAiModalOpen, aiModalTab, settings, showToast, printData, isSearchOpen } = useCenter();
  const { themeConfig } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved !== null) return saved === 'true';
    }
    return false; // Open menu by default ("يفتح بمانيو")
  });

  useEffect(() => {
    try {
      localStorage.setItem('sidebar_collapsed', String(isSidebarCollapsed));
    } catch (e) {}
  }, [isSidebarCollapsed]);

  // Robust URL Parser supporting both Search Params (?view=...&task=...) and Hash Params (#student-portal?task=...)
  const parseNavigationState = (): { tab: string; taskId: string | null } => {
    if (typeof window === 'undefined') return { tab: 'dashboard', taskId: null };

    const searchParams = new URLSearchParams(window.location.search);
    const lockedPwaScope = getLockedPwaScope();
    if (lockedPwaScope === 'lab') return { tab: 'kiosk', taskId: searchParams.get('task') };
    if (lockedPwaScope === 'trainer') return { tab: 'trainer_portal', taskId: searchParams.get('task') };
    if (lockedPwaScope === 'student') return { tab: 'student_portal', taskId: searchParams.get('task') };
    if (lockedPwaScope === 'parent') return { tab: 'parent_portal', taskId: searchParams.get('task') };

    if (searchParams.has('verifyReceipt') || searchParams.has('receipt') || searchParams.has('verify') || searchParams.has('id') || searchParams.has('serial') || searchParams.has('attestation')) {
      return { tab: 'verify_document', taskId: null };
    }
    if (searchParams.has('post')) {
      const hasAdminToken = Boolean(sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token'));
      return { tab: hasAdminToken ? 'nagah_book' : 'public_home', taskId: null };
    }

    let view = searchParams.get('view');
    let taskId = searchParams.get('task');

    // Parse direct pathname (e.g. /student, /parent, /trainer, /student-portal, /parent-portal, /trainer-portal)
    const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (pathname && !view) {
      if (['student', 'student-portal', 'student_portal', 'students'].includes(pathname)) view = 'student-portal';
      else if (['parent', 'parent-portal', 'parent_portal', 'parents'].includes(pathname)) view = 'parent-portal';
      else if (['trainer', 'trainer-portal', 'trainer_portal', 'trainers', 'teacher', 'teacher-portal', 'teacher_portal', 'accountant'].includes(pathname)) view = 'trainer-portal';
      else if (['kiosk', 'lab', 'student-kiosk', 'student_kiosk'].includes(pathname)) view = 'kiosk';
      else if (['nagahhoot', 'nagah_hoot', 'hoot'].includes(pathname)) view = 'nagahhoot';
      else if (['exam', 'interactive-exam', 'exams'].includes(pathname)) view = 'interactive-exam';
      else if (['login', 'signin', 'auth', 'admin'].includes(pathname)) view = 'login';
    }

    // Parse location.hash (e.g. #student-portal?task=assign-123 or #quiz-challenge?task=assign-123)
    const hash = window.location.hash || '';
    if (hash.startsWith('#')) {
      const raw = hash.slice(1);
      const [hashPath, hashQuery] = raw.split('?');
      if (hashPath) {
        if (!view) view = hashPath;
      }
      if (hashQuery) {
        const hp = new URLSearchParams(hashQuery);
        if (!taskId) taskId = hp.get('task');
        if (!view && hp.get('view')) view = hp.get('view');
      }
    }

    // Direct link to assignment or quiz challenge (e.g. from WhatsApp)
    if (taskId && (!view || view === 'dashboard' || view === 'public_home' || view === 'login')) {
      view = 'student-portal';
    }

    const appRoleParam = (searchParams.get('appRole') || (typeof window !== 'undefined' ? (window as any)?.nagahDesktop?.getAppRole?.() || sessionStorage.getItem('nagah_desktop_app_role') || '' : '')).toLowerCase();
    if (appRoleParam && ['lab', 'tr', 'nagah', 'student', 'teacher', 'admin', 'accountant'].includes(appRoleParam)) {
      try { sessionStorage.setItem('nagah_desktop_app_role', appRoleParam); } catch {}
    }

    if (!view && (appRoleParam === 'lab' || appRoleParam === 'student')) {
      return { tab: 'kiosk', taskId };
    }
    if (!view && (appRoleParam === 'tr' || appRoleParam === 'teacher')) {
      return { tab: 'trainer_portal', taskId };
    }
    if (!view && appRoleParam === 'accountant') {
      const hasAdminToken = Boolean(sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token'));
      return { tab: hasAdminToken ? 'finance' : 'trainer_portal', taskId };
    }

    if (view) {
      if (['kiosk', 'lab', 'lab_kiosk', 'student_kiosk'].includes(view)) return { tab: 'kiosk', taskId };
      if (['public_home', 'public-home', 'home', 'landing', 'public'].includes(view) || searchParams.get('home') === '1') {
        return { tab: 'public_home', taskId };
      }
      return { tab: view, taskId };
    }
    if (searchParams.get('home') === '1') {
      return { tab: 'public_home', taskId };
    }
    if (searchParams.get('role') === 'trainee_device' || searchParams.get('kiosk') === 'true' || searchParams.get('lab') === 'true') {
      return { tab: 'kiosk', taskId };
    }
    if (searchParams.get('role') === 'student' || searchParams.get('student') === 'true') {
      return { tab: 'student_portal', taskId };
    }
    if (searchParams.get('role') === 'trainer' || searchParams.get('trainer') === 'true' || searchParams.get('role') === 'teacher' || searchParams.get('teacher') === 'true' || searchParams.get('role') === 'accountant' || searchParams.get('accountant') === 'true') {
      return { tab: 'trainer_portal', taskId };
    }
    if (searchParams.get('role') === 'parent' || searchParams.get('parent') === 'true') {
      return { tab: 'parent_portal', taskId };
    }
    if (searchParams.get('role') === 'exam' || searchParams.get('exam') === 'true') {
      return { tab: 'interactive-exam', taskId };
    }
    if (searchParams.get('role') === 'registration' || searchParams.get('register') === 'true') {
      return { tab: 'register', taskId };
    }
    if (searchParams.get('trainer_register') === 'true' || searchParams.get('role') === 'trainer_registration' || searchParams.get('register_trainer') === 'true') {
      return { tab: 'register-trainer', taskId };
    }
    if (searchParams.get('role') === 'admin' || searchParams.get('login') === 'true' || searchParams.get('signin') === 'true') {
      return { tab: 'login', taskId };
    }
    if (searchParams.get('projector') === 'true') return { tab: 'dashboard', taskId };

    if (lockedPwaScope === 'admin') {
      const isSignedTok = (t: string | null) => Boolean(t && t.startsWith('nagah_v1.') && t.split('.').length === 3);
      const hasAdminTok = isSignedTok(sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token'));
      return { tab: hasAdminTok ? 'dashboard' : 'login', taskId };
    }

    // If no specific view or path is specified on the root URL, auto-resume the user's saved authenticated portal
    if (!view && (!pathname || pathname === '')) {
      if (typeof window !== 'undefined') {
        const isSignedTok = (t: string | null) => Boolean(t && t.startsWith('nagah_v1.') && t.split('.').length === 3);
        const hasAdminToken = isSignedTok(sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token'));
        const hasTrainerToken = Boolean(
          (sessionStorage.getItem('nagah_trainer_portal_token') || localStorage.getItem('nagah_trainer_portal_token')) &&
          localStorage.getItem('nagah_active_trainer_id')
        );
        const hasStudentToken = Boolean(
          sessionStorage.getItem('nagah_student_portal_token') || localStorage.getItem('nagah_student_portal_token')
        );
        const hasParentToken = Boolean(
          sessionStorage.getItem('nagah_parent_portal_token') || localStorage.getItem('nagah_parent_portal_token')
        );
        const lastPortal = localStorage.getItem('nagah_last_portal');

        if (lastPortal === 'admin' && hasAdminToken) return { tab: 'dashboard', taskId };
        if (lastPortal === 'trainer' && hasTrainerToken) return { tab: 'trainer_portal', taskId };
        if (lastPortal === 'student' && hasStudentToken) return { tab: 'student_portal', taskId };
        if (lastPortal === 'parent' && hasParentToken) return { tab: 'parent_portal', taskId };

        if (hasAdminToken) return { tab: 'dashboard', taskId };
        if (hasTrainerToken) return { tab: 'trainer_portal', taskId };
        if (hasStudentToken) return { tab: 'student_portal', taskId };
        if (hasParentToken) return { tab: 'parent_portal', taskId };

        // Hardware/cryptographically verified Trusted Owner Device:
        // Enter the main login flow directly (bypassing the 5-tap logo secret corridor & secret code)
        // UNLESS the owner explicitly clicked Sign Out (which intentionally returns to the outer screen).
        if (isTrustedOwnerDeviceSync() && !isExplicitlySignedOut()) {
          return { tab: 'login', taskId };
        }
      }
      return { tab: 'public_home', taskId };
    }

    return { tab: 'dashboard', taskId };
  };

  const [navState, setNavState] = useState<{ tab: string; taskId: string | null }>(() => parseNavigationState());
  const activeTab = navState.tab;
  const directTaskId = navState.taskId;

  const lockedPwaScope = getLockedPwaScope();

  const setActiveTab = (tab: string) => {
    const nextScope = resolvePwaScopeFromTab(tab, isAuthenticated);

    // Allow visiting public_home (Nagah Book landing) from any portal's Home badge
    const isGoingPublicHome = tab === 'public_home' || tab === 'home' || tab === 'public';
    try {
      if (isGoingPublicHome) {
        sessionStorage.setItem('nagah_explicit_home_visit', 'true');
      } else {
        sessionStorage.removeItem('nagah_explicit_home_visit');
      }
    } catch {}

    // Enforce strict post-install permission boundary when running inside a scoped installed PWA
    if (!isGoingPublicHome && lockedPwaScope && lockedPwaScope !== 'home') {
      if (lockedPwaScope === 'lab' && nextScope !== 'lab') return;
      if (lockedPwaScope === 'trainer' && nextScope !== 'trainer') return;
      if (lockedPwaScope === 'student' && nextScope !== 'student') return;
      if (lockedPwaScope === 'parent' && nextScope !== 'parent') return;
      if (lockedPwaScope === 'admin' && nextScope !== 'admin') return;
    }

    // When crossing PWA scope boundaries in a regular web browser (e.g., Cloud / -> /lab or /trainer-portal),
    // perform a clean navigation to the section's canonical path so the browser binds its Install App prompt
    // strictly to that section's scoped manifest instead of the previous page's manifest.
    if (typeof window !== 'undefined' && !(window as any).nagahDesktop) {
      if (isGoingPublicHome && activeTab !== 'public_home') {
        window.location.assign('/?view=public_home&home=1');
        return;
      }
      const currentScope = resolvePwaScopeFromTab(activeTab, isAuthenticated);
      if (nextScope !== currentScope) {
        const targetPath = getCanonicalPathForScope(nextScope);
        const curPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
        if (curPath !== targetPath) {
          window.location.assign(targetPath);
          return;
        }
      }
    }

    setNavState(prev => ({ ...prev, tab: isGoingPublicHome ? 'public_home' : tab }));
  };

  // Sync tab with URL search parameter, hash, explicit sign-out navigation, & hardware-bound owner device verification
  useEffect(() => {
    purgeLegacyUntrustedOwnerFlags();
    const handleUrlChange = () => {
      setNavState(parseNavigationState());
    };
    const handleExplicitNav = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.view) {
        setNavState((prev) => ({ ...prev, tab: String(detail.view) }));
      }
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('nagah-navigate', handleExplicitNav);

    verifyTrustedOwnerDeviceLive()
      .then((state) => {
        const sp = new URLSearchParams(window.location.search || '');
        let explicitSessionHome = false;
        try {
          explicitSessionHome = sessionStorage.getItem('nagah_explicit_home_visit') === 'true';
        } catch {}
        const explicitlyOnHome = explicitSessionHome || sp.get('home') === '1' || sp.get('view') === 'public_home';
        if (!explicitlyOnHome && state.isTrustedOwnerDevice && !state.explicitLoggedOut) {
          setNavState((prev) => (prev.tab === 'public_home' ? { ...prev, tab: 'login' } : prev));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('nagah-navigate', handleExplicitNav);
    };
  }, []);

  // Keep the active <link rel="manifest"> strictly synced to the section currently on screen
  useEffect(() => {
    const scope = lockedPwaScope || resolvePwaScopeFromTab(activeTab, isAuthenticated);
    syncManifestLinkForScope(scope);
  }, [activeTab, isAuthenticated, lockedPwaScope]);

  const activeDesktopRole =
    typeof window !== 'undefined'
      ? (new URLSearchParams(window.location.search).get('appRole') ||
          sessionStorage.getItem('nagah_desktop_app_role') ||
          '').toLowerCase()
      : '';

  // Automatically transition out of login view into dashboard (or finance for Accountant) as soon as login succeeds
  useEffect(() => {
    if (isAuthenticated && (activeTab === 'login' || activeTab === 'signin' || activeTab === 'auth')) {
      setNavState(prev => ({
        ...prev,
        tab: activeDesktopRole === 'accountant' || user?.role === 'accountant' ? 'finance' : 'dashboard'
      }));
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('view') || url.pathname === '/login') {
          const qs = new URLSearchParams();
          if (activeDesktopRole) qs.set('appRole', activeDesktopRole);
          if (lockedPwaScope === 'admin') qs.set('pwa_app', 'admin');
          const qStr = qs.toString();
          window.history.replaceState({}, '', `/admin${qStr ? `?${qStr}` : ''}`);
        }
      } catch {}
    }
  }, [isAuthenticated, activeTab, activeDesktopRole, user?.role, lockedPwaScope]);

  // Keep SEO title, canonical URL, and meta description accurate per public route
  useEffect(() => {
    const PUBLIC_SEO: Record<string, { title: string; description: string; path: string }> = {
      public_home: {
        title: 'النجاح للتدريب والاستشارات',
        description: 'النجاح للتدريب والاستشارات — منصة تعليمية وتدريبية عالمية عبر الإنترنت لبرامج التدريب وتكنولوجيا المعلومات ICT واللغات والاختبارات التفاعلية والشهادات الرقمية.',
        path: '/'
      },
      'student-portal': {
        title: 'بوابة الطلاب | النجاح للتدريب والاستشارات',
        description: 'بوابة الطلاب في النجاح للتدريب والاستشارات لمتابعة الحصص والواجبات والاختبارات التفاعلية والنقاط والشهادات الرقمية.',
        path: '/student-portal'
      },
      student_portal: {
        title: 'بوابة الطلاب | النجاح للتدريب والاستشارات',
        description: 'بوابة الطلاب في النجاح للتدريب والاستشارات لمتابعة الحصص والواجبات والاختبارات التفاعلية والنقاط والشهادات الرقمية.',
        path: '/student-portal'
      },
      'parent-portal': {
        title: 'بوابة أولياء الأمور | النجاح للتدريب والاستشارات',
        description: 'بوابة أولياء الأمور في النجاح للتدريب والاستشارات لمتابعة حضور الأبناء ونتائجهم وتقاريرهم التدريبية لحظياً.',
        path: '/parent-portal'
      },
      parent_portal: {
        title: 'بوابة أولياء الأمور | النجاح للتدريب والاستشارات',
        description: 'بوابة أولياء الأمور في النجاح للتدريب والاستشارات لمتابعة حضور الأبناء ونتائجهم وتقاريرهم التدريبية لحظياً.',
        path: '/parent-portal'
      },
      'trainer-portal': {
        title: 'بوابة المدربين | النجاح للتدريب والاستشارات',
        description: 'بوابة المدربين في النجاح للتدريب والاستشارات لإدارة الجلسات التفاعلية والحضور والتقييمات والواجبات.',
        path: '/trainer-portal'
      },
      trainer_portal: {
        title: 'بوابة المدربين | النجاح للتدريب والاستشارات',
        description: 'بوابة المدربين في النجاح للتدريب والاستشارات لإدارة الجلسات التفاعلية والحضور والتقييمات والواجبات.',
        path: '/trainer-portal'
      },
      'interactive-exam': {
        title: 'الاختبارات التفاعلية | النجاح للتدريب والاستشارات',
        description: 'الاختبارات التفاعلية في النجاح للتدريب والاستشارات للتدريب والتقييم الفوري في تكنولوجيا المعلومات ICT واللغات.',
        path: '/interactive-exam'
      },
      register: {
        title: 'تسجيل طالب جديد | النجاح للتدريب والاستشارات',
        description: 'التسجيل الإلكتروني في برامج ودورات النجاح للتدريب والاستشارات عبر الإنترنت.',
        path: '/?view=register'
      },
      'register-trainer': {
        title: 'انضمام المدربين | النجاح للتدريب والاستشارات',
        description: 'نموذج انضمام المدربين والخبراء إلى فريق النجاح للتدريب والاستشارات.',
        path: '/?view=register-trainer'
      }
    };

    const PRIVATE_ROBOTS_VIEWS = new Set([
      'kiosk', 'lab', 'lab_kiosk', 'student_kiosk',
      'interactive_sessions', 'login', 'signin', 'auth', 'dashboard',
      'admin', 'settings', 'finance', 'audit_logs', 'reports'
    ]);
    let robotsEl = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsEl) {
      robotsEl = document.createElement('meta');
      robotsEl.name = 'robots';
      document.head.appendChild(robotsEl);
    }
    if (PRIVATE_ROBOTS_VIEWS.has(activeTab)) {
      robotsEl.setAttribute('content', 'noindex, nofollow, noarchive');
    } else {
      robotsEl.setAttribute('content', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
    }

    const meta = PUBLIC_SEO[activeTab];
    if (!meta) return;

    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', `${getExternalCloudBaseUrl()}${meta.path}`);
  }, [activeTab]);

  // Ask browser once to lock local IndexedDB/cache as persistent so it resists automatic cache eviction
  useEffect(() => {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
        navigator.storage.persisted?.().then((already) => {
          if (!already) navigator.storage.persist().catch(() => {});
        }).catch(() => {});
      }
    } catch {}
  }, []);

  // Helper to render public/standalone views without duplicated wrappers
  const renderPublicView = () => {
    switch (activeTab) {
      case 'kiosk':
      case 'lab':
      case 'lab_kiosk':
      case 'student_kiosk':
        return <StudentKioskView />;
      case 'interactive_sessions':
        if (!isAuthenticated && typeof window !== 'undefined' && (sessionStorage.getItem('nagah_trainer_passcode_unlocked') === 'true' || localStorage.getItem('nagah_trainer_passcode_unlocked') === 'true')) {
          return <StudentKioskView />;
        }
        return null;
      case 'nagahhoot':
      case 'nagah_hoot':
      case 'hoot':
        return <NagahHootPlayerArena standalone={true} onClose={() => setActiveTab('public_home')} />;
      case 'interactive-exam':
      case 'interactive_exam':
      case 'exam':
        return <PublicInteractiveExamView onBack={() => setActiveTab('public_home')} />;
      case 'projector':
        return <PublicHomeView onNavigate={(view) => setActiveTab(view)} />;
      case 'public':
      case 'home':
      case 'landing':
      case 'public_home':
      case 'public-home':
      case 'public_landing':
        return <PublicHomeView onNavigate={(view) => setActiveTab(view)} />;
      case 'login':
      case 'signin':
      case 'auth':
        return isAuthenticated ? null : <LoginView appRole={activeDesktopRole || undefined} />;
      case 'register':
      case 'apply':
      case 'signup':
      case 'register-student':
        return (
          <PortalAccessGuard portalKey="register" portalLabel="صفحة التسجيل" onBack={() => setActiveTab('public_home')}>
            <PublicRegistrationView onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'register-trainer':
      case 'register_trainer':
      case 'trainer_registration':
      case 'trainer-registration':
        return (
          <PortalAccessGuard portalKey="register" portalLabel="تسجيل المدربين" onBack={() => setActiveTab('public_home')}>
            <PublicTrainerRegistrationView onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'student':
      case 'student-portal':
      case 'student_portal':
        return (
          <PortalAccessGuard portalKey="student" portalLabel="بوابة الطالب" onBack={() => setActiveTab('public_home')}>
            <PublicStudentPortalView directTaskId={directTaskId} onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'parent':
      case 'parent-portal':
      case 'parent_portal':
        return (
          <PortalAccessGuard portalKey="parent" portalLabel="بوابة ولي الأمر" onBack={() => setActiveTab('public_home')}>
            <PublicParentPortalView onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'portal':
      case 'family':
        return (
          <PortalAccessGuard portalKey="student" portalLabel="بوابة الطالب" onBack={() => setActiveTab('public_home')}>
            <PublicStudentPortalView directTaskId={directTaskId} onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'quiz-challenge':
      case 'challenge':
        return (
          <PortalAccessGuard portalKey="student" portalLabel="بوابة التحديات" onBack={() => setActiveTab('public_home')}>
            <PublicStudentPortalView directTaskId={directTaskId} onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'trainer':
      case 'trainer-portal':
      case 'trainer_portal':
      case 'teacher':
      case 'teacher-portal':
      case 'teacher_portal':
        return (
          <PortalAccessGuard portalKey="trainer" portalLabel="بوابة المدرب" onBack={() => setActiveTab('public_home')}>
            <PublicTrainerPortalView standalone={true} onBack={() => setActiveTab('public_home')} />
          </PortalAccessGuard>
        );
      case 'verify_document':
        return <PublicVerificationView onBack={() => { window.location.href = window.location.origin; }} />;
      default:
        return null;
    }
  };

  const standaloneView = renderPublicView();
  useEffect(() => {
    const detach = attachVaultWindowLifecycle();
    return () => detach();
  }, []);

  if (standaloneView) {
    const isTrainerStandalone = ['trainer', 'trainer-portal', 'trainer_portal', 'teacher', 'teacher-portal', 'teacher_portal'].includes(activeTab);
    const hasDedicatedStudentOrb = [
      'student', 'student-portal', 'student_portal',
      'kiosk', 'lab', 'lab_kiosk', 'student_kiosk'
    ].includes(activeTab);
    const isStudentOrPublicStandalone = [
      'portal', 'family',
      'quiz-challenge', 'challenge',
      'interactive_sessions', 'nagahhoot', 'nagah_hoot', 'hoot', 'projector',
      'public', 'home', 'landing', 'public_home', 'public-home', 'public_landing',
      'parent', 'parent-portal', 'parent_portal'
    ].includes(activeTab);
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        {standaloneView}
        {isTrainerStandalone && <FloatingTeachingToolsOverlay portalMode="trainer" />}
        {!isTrainerStandalone && !hasDedicatedStudentOrb && isStudentOrPublicStandalone && <FloatingTeachingToolsOverlay portalMode="student" />}
        <ToastContainer />
        {printData?.isOpen && <PrintModal />}
        <PwaUpdateToast />
        <LocalVaultConsentModal />
        {isTrainerStandalone && <RemoteUpdatePromptBanner />}
      </Suspense>
    );
  }

  // Authentication check
  if (isLoading) {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-gradient-to-br from-white via-slate-50/40 to-amber-50/35 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 text-slate-900 dark:text-slate-100 gap-4">
        <div className="flex flex-col items-center gap-3 px-7 py-6 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-lg">
          <div className="w-11 h-11 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-black tracking-wide text-slate-800 dark:text-amber-300">جارٍ تجهيز الشاشة والبيانات...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <LoginView appRole={activeDesktopRole || undefined} />
      </Suspense>
    );
  }

  // Strict desktop app isolation: Accountant Desktop enforces accountant-only tabs; Teacher Desktop locks out admin/finance tabs
  if (activeDesktopRole === 'accountant' && user && !['accountant', 'super_admin', 'branch_manager'].includes(user.role)) {
    return <AccessDeniedView tabId="تطبيق المحاسب — مصرح لحساب المحاسب فقط" onGoHome={() => { window.location.href = '/?appRole=accountant'; }} />;
  }
  if (activeDesktopRole === 'teacher' && user && user.role === 'accountant') {
    return <AccessDeniedView tabId="تطبيق المدرب — غير مصرح لحساب المحاسب" onGoHome={() => { window.location.href = '/?appRole=accountant'; }} />;
  }

  // Render Active Tab View Directly & Safely
  const renderActiveView = () => {
    if (activeDesktopRole === 'accountant' && !['dashboard', 'finance', 'expenses', 'reports'].includes(activeTab)) {
      return <AccessDeniedView tabId={activeTab} onGoHome={() => setActiveTab('finance')} />;
    }
    // Helper to guard view rendering
    const guard = (permId: string, component: React.ReactNode) => {
      if (!hasPermission(user, settings, permId)) {
        return <AccessDeniedView tabId={permId} onGoHome={() => setActiveTab(activeDesktopRole === 'accountant' ? 'finance' : 'dashboard')} />;
      }
      return component;
    };

    switch (activeTab) {
      case 'dashboard':
        return guard('dashboard', <DashboardView onNavigate={setActiveTab} />);
      case 'nagah_book':
      case 'points':
        return (
          <PublicExcellenceWall
            mode="admin"
            fullWidth
            centerName={settings?.centerName}
            centerLogo={settings?.logoUrl}
            currentUser={{
              role: 'admin',
              name: settings?.centerName || 'النجاح للتدريب والاستشارات',
              photo: settings?.logoUrl
            }}
            onShowToast={showToast}
            onBackHome={() => setActiveTab('dashboard')}
          />
        );
      case 'trainers':
        return guard('trainers', <TrainersView />);
      case 'trainees':
        return guard('trainees', <TraineesView />);
      case 'programs':
        return guard('programs', <ProgramsView />);
      case 'courses':
        return guard('courses', <CoursesView />);
      case 'groups':
        return guard('groups', <GroupsView onNavigate={setActiveTab} />);
      case 'lab_schedule':
        return guard('lab_schedule', <LabScheduleView />);
      case 'attendance':
        return guard('interactive', <InteractiveSessionsView initialTab="roster" />);
      case 'finance':
        return guard('finance', <FinanceView />);
      case 'expenses':
        return guard('finance', <FinanceView initialTab="expenses" />);
      case 'exams':
        return guard('exams', <ExamsView />);
      case 'homeworks':
        return guard('homeworks', <HomeworksView />);
      case 'interactive':
        return guard('interactive', <InteractiveSessionsView />);
      case 'messages':
        return guard('messages', <MessagesView onNavigate={(view) => setActiveTab(view as any)} />);
      case 'reports':
        return guard('reports', <ReportsView />);
      case 'certificates':
        return guard('certificates', <CertificatesView />);
      case 'branches':
        return guard('branches', <BranchesView />);
      case 'ai_developer':
        return guard('ai_developer', <NagahAiDeveloperView />);
      case 'audit':
      case 'audit_logs':
        return guard('audit', <AuditLogsView />);
      case 'settings':
        return guard('settings', <SettingsView />);
      case 'student_portal':
        return <PublicStudentPortalView onBack={() => setActiveTab('dashboard')} />;
      case 'parent_portal':
        return <PublicParentPortalView onBack={() => setActiveTab('dashboard')} />;
      case 'trainer_portal':
        return <PublicTrainerPortalView onBack={() => setActiveTab('dashboard')} />;
      default:
        return guard('dashboard', <DashboardView onNavigate={setActiveTab} />);
    }
  };

  return (
    <div 
      id="app-root-container"
      className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden bg-white dark:bg-[#080a14] text-slate-900 dark:text-slate-100 antialiased selection:bg-blue-600 selection:text-white font-sans"
      style={{
        backgroundColor: themeConfig.colors.bgMain,
        color: themeConfig.colors.textPrimary
      }}
      dir="rtl"
    >
      {/* Top Header - Locked & Stationary */}
      <Suspense fallback={<div className="h-14 w-full bg-white/90 dark:bg-slate-900/90 border-b border-slate-200/70 dark:border-slate-800 shrink-0" />}>
        <Header 
          toggleSidebar={() => setIsSidebarCollapsed(prev => !prev)} 
          onNavigate={setActiveTab} 
        />
      </Suspense>

      {/* Main Body with Sidebar and Content */}
      <div className="flex-1 min-h-0 min-w-0 flex overflow-hidden relative bg-white dark:bg-[#080a14]">
        {/* Right Sidebar (in RTL) */}
        <Suspense fallback={null}>
          <Sidebar 
            currentView={activeTab}
            activeTab={activeTab}
            onNavigate={setActiveTab}
            onTabChange={setActiveTab}
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
          />
        </Suspense>

        {/* Dynamic Main View Area - Independent Touch & Momentum Scroll Container */}
        <main 
          id="main-content-scrollable"
          className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden px-3 sm:px-6 py-4 pb-24 md:pb-8 custom-scrollbar overscroll-contain transition-all duration-300 bg-white dark:bg-[#080a14]"
        >
          <ErrorBoundary key={activeTab} fallbackTitle={`حدث خطأ في تحميل هذا التبويب (${activeTab})`}>
            <Suspense fallback={<ViewLoadingFallback />}>
              {renderActiveView()}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Mobile App Navigation (Bottom Bar on small screens) */}
      <Suspense fallback={null}>
        <MobileAppNavigation 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
        />
      </Suspense>

      {/* Global Overlays, Modals, and Widgets */}
      <ToastContainer />
      <Suspense fallback={null}>
        {printData?.isOpen && <PrintModal />}
        {isSearchOpen && <GlobalSearchModal onNavigate={(view) => setActiveTab(view)} />}
        {isAiModalOpen && (
          <AiAssistantsModal 
            isOpen={isAiModalOpen} 
            onClose={() => setIsAiModalOpen(false)} 
            initialTab={aiModalTab} 
          />
        )}
        {/* Floating Teaching Tools Overlay across Admin Main Platform, Trainer Portal & Student/Parent Portal Previews */}
        {activeDesktopRole !== 'accountant' && user?.role !== 'accountant' && activeTab !== 'student_portal' && (
          <FloatingTeachingToolsOverlay
            portalMode={activeTab === 'parent_portal' ? 'student' : 'trainer'}
          />
        )}
        <PwaUpdateToast />
        <IdleSleepWatcher />
        <AutoLocalBackupWatcher />
        <LocalVaultConsentModal />
        <RemoteUpdatePromptBanner />
      </Suspense>
      <AudioAutoplayUnlockBanner />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CenterProvider>
          <AppContent />
          <Suspense fallback={null}>
            <ModalAutoFitController />
          </Suspense>
        </CenterProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

