import React, { useEffect, useState } from 'react';
import { DownloadCloud, RefreshCw, UploadCloud, X } from 'lucide-react';
import {
  checkRemoteDeltaPromptOnce,
  dismissRemoteUpdateForVersion,
  flushSessionOutbox,
  getPendingOutboxCountSync,
  markRemoteSyncSeenNow
} from '../services/localCourseVaultService';

function isStudentOrLabKioskRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
  const view = (new URLSearchParams(window.location.search).get('view') || '').toLowerCase().trim();
  if (
    path === '/lab' ||
    path.startsWith('/lab/') ||
    path === '/kiosk' ||
    path === '/student-kiosk' ||
    path === '/student' ||
    path === '/parent' ||
    path === '/register' ||
    path === '/register-trainer'
  ) {
    return true;
  }
  return [
    'kiosk',
    'lab',
    'lab_kiosk',
    'student_kiosk',
    'student',
    'student_portal',
    'student-portal',
    'parent',
    'parent_portal',
    'parent-portal',
    'public_home',
    'public-home',
    'public',
    'register',
    'register-trainer',
    'interactive-exam'
  ].includes(view);
}

export const RemoteUpdatePromptBanner: React.FC = () => {
  const [pendingOutboxCount, setPendingOutboxCount] = useState(() => getPendingOutboxCountSync());
  const [hasRemoteUpdates, setHasRemoteUpdates] = useState(false);
  const [remoteTimestamp, setRemoteTimestamp] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const suppressedOnThisRoute = isStudentOrLabKioskRoute();

  useEffect(() => {
    if (suppressedOnThisRoute) return;

    const refreshPending = () => setPendingOutboxCount(getPendingOutboxCountSync());
    const hideRemoteBanner = () => setHasRemoteUpdates(false);
    window.addEventListener('nagah_vault_status_changed', refreshPending);
    window.addEventListener('nagah_remote_synced', hideRemoteBanner);

    // Wait 8s so initial dashboard refreshAll() finishes and stamps markRemoteSyncSeenNow() first
    const timer = setTimeout(() => {
      checkRemoteDeltaPromptOnce()
        .then((res) => {
          if (res.mode === 'remote' && res.hasUpdates) {
            setHasRemoteUpdates(true);
            setRemoteTimestamp(res.lastMetaUpdate || Date.now());
          }
        })
        .catch(() => {});
    }, 8000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('nagah_vault_status_changed', refreshPending);
      window.removeEventListener('nagah_remote_synced', hideRemoteBanner);
    };
  }, [suppressedOnThisRoute]);

  if (suppressedOnThisRoute) {
    return null;
  }

  const handleFlushOutboxNow = async () => {
    setIsSyncing(true);
    try {
      await flushSessionOutbox({ flushCloudNow: true });
      setPendingOutboxCount(getPendingOutboxCountSync());
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDownloadNow = () => {
    markRemoteSyncSeenNow(remoteTimestamp || Date.now());
    setHasRemoteUpdates(false);
    window.dispatchEvent(new CustomEvent('nagah_manual_remote_sync'));
  };

  const handleDismissRemote = () => {
    dismissRemoteUpdateForVersion(remoteTimestamp || Date.now());
    setHasRemoteUpdates(false);
  };

  if (pendingOutboxCount === 0 && !hasRemoteUpdates) {
    return null;
  }

  return (
    <div
      className="fixed bottom-4 left-4 z-[160] flex flex-col gap-2 max-w-xs w-[calc(100vw-2rem)]"
      dir="rtl"
    >
      {pendingOutboxCount > 0 && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 shadow-lg text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <UploadCloud className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="font-bold truncate tabular-nums">
              {pendingOutboxCount} تعديلات محفوظة محلياً
            </span>
          </div>
          <button
            type="button"
            onClick={handleFlushOutboxNow}
            disabled={isSyncing}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>مزامنة الآن</span>
          </button>
        </div>
      )}

      {hasRemoteUpdates && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/90 border border-indigo-200 dark:border-indigo-700 text-indigo-900 dark:text-indigo-100 shadow-lg text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <DownloadCloud className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span className="font-bold truncate">تتوفر بيانات أحدث من السنتر</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleDownloadNow}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer"
            >
              تحديث البيانات
            </button>
            <button
              type="button"
              onClick={handleDismissRemote}
              className="px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[11px] cursor-pointer"
              title="لاحقاً"
            >
              لاحقاً
            </button>
            <button
              type="button"
              onClick={handleDismissRemote}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
