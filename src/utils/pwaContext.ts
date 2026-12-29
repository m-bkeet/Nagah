/**
 * Context-aware PWA scope & permission isolation helper.
 * Ensures that wherever the user stands (Main Platform Home, Lab, Admin Dashboard,
 * Trainer Portal, Student Portal, or Parent Portal), installing the PWA installs
 * ONLY that exact section with its own manifest, start_url, scope, and permissions.
 */

export type PwaAppScope = 'home' | 'lab' | 'admin' | 'trainer' | 'student' | 'parent';

export interface PwaScopeConfig {
  scope: PwaAppScope;
  manifestHref: string;
  canonicalPath: string;
  appName: string;
  shortName: string;
  installLabel: string;
  installSubtitle: string;
}

export const PWA_SCOPE_CONFIG: Record<PwaAppScope, PwaScopeConfig> = {
  home: {
    scope: 'home',
    manifestHref: '/manifest.json?v=4',
    canonicalPath: '/',
    appName: 'النجاح للتدريب والاستشارات',
    shortName: 'النجاح',
    installLabel: 'تثبيت منصة النجاح',
    installSubtitle: 'الواجهة الرئيسية والمنصة الكاملة وجميع البوابات'
  },
  lab: {
    scope: 'lab',
    manifestHref: '/manifest-kiosk.json?v=4',
    canonicalPath: '/lab',
    appName: 'معمل النجاح',
    shortName: 'معمل النجاح',
    installLabel: 'تثبيت معمل النجاح فقط',
    installSubtitle: 'بوابة معمل الحاسب للطلاب فقط (بصلاحيات المعمل وحده)'
  },
  admin: {
    scope: 'admin',
    manifestHref: '/manifest-admin.json?v=4',
    canonicalPath: '/admin',
    appName: 'منصة النجاح - الإدارة',
    shortName: 'إدارة النجاح',
    installLabel: 'تثبيت منصة الإدارة',
    installSubtitle: 'لوحة إدارة منصة النجاح الكاملة'
  },
  trainer: {
    scope: 'trainer',
    manifestHref: '/manifest-trainer.json?v=4',
    canonicalPath: '/trainer-portal',
    appName: 'بوابة المدرب - النجاح',
    shortName: 'مدرب النجاح',
    installLabel: 'تثبيت بوابة المدرب',
    installSubtitle: 'بوابة المدرب والمحاسب فقط بصلاحياتها'
  },
  student: {
    scope: 'student',
    manifestHref: '/manifest-student.json?v=4',
    canonicalPath: '/student-portal',
    appName: 'بوابة الطلاب - النجاح',
    shortName: 'طالب النجاح',
    installLabel: 'تثبيت بوابة الطالب',
    installSubtitle: 'بوابة الطالب فقط بصلاحيات الطالب'
  },
  parent: {
    scope: 'parent',
    manifestHref: '/manifest-parent.json?v=4',
    canonicalPath: '/parent-portal',
    appName: 'بوابة ولي الأمر - النجاح',
    shortName: 'ولي الأمر',
    installLabel: 'تثبيت بوابة ولي الأمر',
    installSubtitle: 'بوابة ولي الأمر فقط لمتابعة الأبناء'
  }
};

const LOCK_STORAGE_KEY = 'nagah_pwa_locked_scope';
const VALID_SCOPES: ReadonlyArray<PwaAppScope> = ['lab', 'admin', 'trainer', 'student', 'parent'];

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export function getLockedPwaScope(): PwaAppScope | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search || '');
    const fromQuery = (params.get('pwa_app') || '').toLowerCase() as PwaAppScope;
    if (VALID_SCOPES.includes(fromQuery)) {
      sessionStorage.setItem(LOCK_STORAGE_KEY, fromQuery);
      return fromQuery;
    }
    if (isStandaloneDisplayMode()) {
      const stored = (sessionStorage.getItem(LOCK_STORAGE_KEY) || '').toLowerCase() as PwaAppScope;
      if (VALID_SCOPES.includes(stored)) return stored;

      // Fallback: infer scope from standalone start pathname when launched from an installed scoped PWA
      const path = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase();
      if (path === '/lab' || path === '/kiosk') return 'lab';
      if (path === '/trainer-portal') return 'trainer';
      if (path === '/student-portal') return 'student';
      if (path === '/parent-portal') return 'parent';
      if (path === '/admin') return 'admin';
    }
  } catch {}
  return null;
}

export function isLockedToPwaScope(scope: PwaAppScope): boolean {
  return getLockedPwaScope() === scope;
}

export function resolvePwaScopeFromTab(tab: string, isAuthenticatedAdmin = false): PwaAppScope {
  const t = String(tab || '').toLowerCase();
  if (['kiosk', 'lab', 'lab_kiosk', 'student_kiosk'].includes(t)) return 'lab';
  if (['trainer', 'trainer-portal', 'trainer_portal', 'teacher', 'teacher-portal', 'teacher_portal'].includes(t)) {
    return isAuthenticatedAdmin ? 'admin' : 'trainer';
  }
  if (['student', 'student-portal', 'student_portal', 'portal', 'family', 'quiz-challenge', 'challenge'].includes(t)) {
    return isAuthenticatedAdmin ? 'admin' : 'student';
  }
  if (['parent', 'parent-portal', 'parent_portal'].includes(t)) {
    return isAuthenticatedAdmin ? 'admin' : 'parent';
  }
  if (
    [
      'public',
      'home',
      'landing',
      'public_home',
      'public-home',
      'public_landing',
      'projector',
      'interactive-exam',
      'interactive_exam',
      'exam',
      'register',
      'apply',
      'signup',
      'register-student',
      'register-trainer',
      'register_trainer',
      'trainer_registration',
      'trainer-registration',
      'verify_document',
      'nagahhoot',
      'nagah_hoot',
      'hoot'
    ].includes(t)
  ) {
    return 'home';
  }
  // Login & all authenticated Admin Dashboard tabs belong to the Admin Platform PWA
  return 'admin';
}

export function resolvePwaScopeFromLocation(): PwaAppScope {
  if (typeof window === 'undefined') return 'home';
  const locked = getLockedPwaScope();
  if (locked) return locked;
  const p = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
  const q = new URLSearchParams(window.location.search || '');
  const view = (q.get('view') || '').toLowerCase();
  if (p === '/lab' || p === '/kiosk' || p === '/lab-portal' || view === 'kiosk' || view === 'lab') return 'lab';
  if (p === '/trainer-portal' || p === '/trainer' || view === 'trainer_portal' || view === 'trainer-portal') return 'trainer';
  if (p === '/student-portal' || p === '/student' || view === 'student_portal' || view === 'student-portal') return 'student';
  if (p === '/parent-portal' || p === '/parent' || view === 'parent_portal' || view === 'parent-portal') return 'parent';
  if (p === '/admin' || p === '/login' || p === '/signin' || view === 'login' || view === 'dashboard') return 'admin';
  return 'home';
}

export function getCurrentPwaScopeConfig(): PwaScopeConfig {
  return PWA_SCOPE_CONFIG[resolvePwaScopeFromLocation()];
}

export function syncManifestLinkForScope(scope: PwaAppScope): void {
  if (typeof document === 'undefined') return;
  const cfg = PWA_SCOPE_CONFIG[scope] || PWA_SCOPE_CONFIG.home;
  try {
    const existing = document.getElementById('nagah-manifest-link') as HTMLLinkElement | null;
    if (!existing || existing.getAttribute('href') !== cfg.manifestHref) {
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
      const next = document.createElement('link');
      next.id = 'nagah-manifest-link';
      next.rel = 'manifest';
      next.href = cfg.manifestHref;
      document.head.appendChild(next);
    }
    const appTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appTitle) appTitle.setAttribute('content', cfg.shortName);
  } catch {}
}

export function getCanonicalPathForScope(scope: PwaAppScope): string {
  return (PWA_SCOPE_CONFIG[scope] || PWA_SCOPE_CONFIG.home).canonicalPath;
}
