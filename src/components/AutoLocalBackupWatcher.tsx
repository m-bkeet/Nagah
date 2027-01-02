import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  appendLocalBackupHistoryLog,
  getBackupUpdatedAtMs,
  getStoredDirectoryHandle,
  isMinimalSeedBackup,
  readSilentDeviceBackup,
  requestPersistentBrowserStorage,
  saveFullBackupToLaptop,
  scoreBackupRichness,
  verifyDirectoryPermission
} from '../services/laptopLocalStorage';
import {
  attachQuotaGatewayLifecycle,
  clearSyncedOutbox,
  drainQuotaOutbox,
  getQuotaOutboxSummary
} from '../services/quotaGatewayService';
import { GoogleDriveService } from '../services/googleDrive';

const ALLOWED_BACKUP_ROLES = new Set(['super_admin', 'admin', 'branch_manager', 'accountant']);
const AUTO_SAVE_INTERVAL_MS = 5 * 60 * 1000; // Silently refresh laptop backup every 5 minutes
const MUTATION_DEBOUNCE_MS = 800; // Flush edits rapidly (<1s) to IndexedDB/OPFS before logout or reload
const MIN_GAP_MS = 1000;

const MERGE_CHECK_KEYS = [
  'branches',
  'users',
  'trainers',
  'courses',
  'programs',
  'groups',
  'trainees',
  'attendance',
  'payments',
  'expenses',
  'trainerSettlements',
  'pointRules',
  'pointTransactions',
  'exams',
  'questions',
  'examResults',
  'sessionGrades',
  'interactiveSessions',
  'certificates',
  'certificateTemplates',
  'trainerAttestations',
  'assignments',
  'homeworkSubmissions',
  'wallPosts'
];

function getItemTimestamp(it: any): number {
  const v = it?.lastModifiedAt || it?.updatedAt || it?.submittedAt || it?.createdAt || 0;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : 0;
}

function hasMissingOrNewerRecords(localData: any, serverData: any): boolean {
  if (!localData || typeof localData !== 'object' || !serverData || typeof serverData !== 'object') {
    return false;
  }
  for (const key of MERGE_CHECK_KEYS) {
    const localArr = Array.isArray(localData[key]) ? localData[key] : null;
    if (!localArr || localArr.length === 0) continue;
    const serverArr = Array.isArray(serverData[key]) ? serverData[key] : [];
    const serverMap = new Map<string, any>();
    for (const item of serverArr) {
      if (item && item.id) {
        serverMap.set(String(item.id), item);
      }
    }
    for (const item of localArr) {
      if (!item || !item.id) continue;
      const id = String(item.id);
      const serverItem = serverMap.get(id);
      if (!serverItem) {
        return true;
      }
      const localTs = getItemTimestamp(item);
      const serverTs = getItemTimestamp(serverItem);
      if (localTs > serverTs) {
        return true;
      }
      if (
        key === 'trainees' &&
        localTs >= serverTs &&
        Number(item.totalPoints ?? item.points ?? 0) > Number(serverItem.totalPoints ?? serverItem.points ?? 0)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Automatic Two-Way Local Device <-> Server/Cloud Sync Watcher (Zero Clicks)
 * On boot:
 *   1. Compares server/cloud data against the device backup (Windows Hard-Drive Bridge,
 *      linked Windows folder, OPFS, and IndexedDB).
 *   2. If the device holds missing or newer records (e.g. saved while offline/cloud quota full),
 *      automatically merges them to the server (and Cloud Firestore when quota allows)
 *      and immediately refreshes the UI.
 * Continuously:
 *   3. Saves the unified snapshot to the hard drive / linked folder / OPFS / IndexedDB
 *      on boot, 3s after any edit, every 90s, and when hiding/minimizing the tab.
 */
export const AutoLocalBackupWatcher: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const inFlightRef = useRef(false);
  const lastRunRef = useRef(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queuedRef = useRef(false);
  const reauthAttemptedRef = useRef(false);
  const reauthListenerActiveRef = useRef(false);
  const bootMergedRef = useRef(false);
  const hasPendingMutationRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const role = String(user.role || '');
    if (role && !ALLOWED_BACKUP_ROLES.has(role)) return;

    requestPersistentBrowserStorage().catch(() => {});
    attachQuotaGatewayLifecycle();

    const triggerBootOutboxDrain = () => {
      try {
        if (getQuotaOutboxSummary().pendingCount === 0) return;
        const tok =
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token') ||
          sessionStorage.getItem('token') ||
          localStorage.getItem('token');
        const hdrs: Record<string, string> = tok ? { Authorization: `Bearer ${tok}` } : {};
        drainQuotaOutbox(hdrs, { force: false })
          .then((r) => {
            if (r.flushed > 0) {
              clearSyncedOutbox();
              window.dispatchEvent(new Event('nagah-local-vault-updated'));
            }
          })
          .catch(() => {});
      } catch {}
    };

    let cleanupReauthListener: (() => void) | null = null;
    let isDisposed = false;

    const detachReauthListener = () => {
      if (cleanupReauthListener) {
        cleanupReauthListener();
        cleanupReauthListener = null;
      }
      reauthListenerActiveRef.current = false;
    };

    const armOneShotFolderReauth = () => {
      if (reauthAttemptedRef.current || reauthListenerActiveRef.current) return;
      reauthListenerActiveRef.current = true;

      const handleFirstGesture = async () => {
        detachReauthListener();
        reauthAttemptedRef.current = true;
        try {
          const handle = await getStoredDirectoryHandle();
          if (!handle) return;
          const granted = await verifyDirectoryPermission(handle, true);
          if (granted) {
            // Re-enable boot merge now that the real Windows folder is readable!
            bootMergedRef.current = false;
            await runSilentSyncAndSave(true, true);
          } else {
            window.dispatchEvent(new Event('nagah-local-vault-updated'));
          }
        } catch {}
      };

      window.addEventListener('pointerdown', handleFirstGesture, { capture: true, once: true });
      cleanupReauthListener = () => {
        window.removeEventListener('pointerdown', handleFirstGesture, { capture: true });
      };
    };

    // Immediately check on mount if a linked folder dropped permission after refresh
    getStoredDirectoryHandle()
      .then(async (handle) => {
        if (!handle || isDisposed) return;
        const alreadyGranted = await verifyDirectoryPermission(handle, false);
        if (!alreadyGranted && !isDisposed) {
          armOneShotFolderReauth();
        }
      })
      .catch(() => {});

    const runSilentSyncAndSave = async (force = false, allowBootMerge = false) => {
      const now = Date.now();
      if (inFlightRef.current) {
        queuedRef.current = true;
        return;
      }
      if (!force && now - lastRunRef.current < MIN_GAP_MS) return;
      inFlightRef.current = true;
      lastRunRef.current = now;
      try {
        let backupData = await api.getBackupData();
        if (!backupData || typeof backupData !== 'object') return;

        // Automatic Two-Way Reconciliation on boot OR whenever server is stuck on minimal 3-trainee default seed
        const serverLooksLikeDefaultSeed = isMinimalSeedBackup(backupData);
        if ((allowBootMerge && !bootMergedRef.current) || serverLooksLikeDefaultSeed) {
          try {
            const localSnap = await readSilentDeviceBackup();
            const localTs = localSnap ? (localSnap.updatedAtMs || getBackupUpdatedAtMs(localSnap.data)) : 0;
            const serverTs = getBackupUpdatedAtMs(backupData);
            const localIsNewer = localTs > serverTs + 1500;
            const localIsRicher =
              localSnap?.data &&
              (scoreBackupRichness(localSnap.data) > scoreBackupRichness(backupData) ||
                hasMissingOrNewerRecords(localSnap.data, backupData) ||
                localIsNewer);
            if (localSnap?.data && !isMinimalSeedBackup(localSnap.data) && localIsRicher) {
              const mergeRes: any = await api.restoreBackupData({ ...localSnap.data, merge: true });
              if (mergeRes?.success) {
                bootMergedRef.current = true;
                const restoredAt = new Date().toISOString();
                await appendLocalBackupHistoryLog({
                  action: 'restore',
                  source: localSnap.source,
                  timestamp: restoredAt,
                  trainees: Array.isArray(localSnap.data.trainees) ? localSnap.data.trainees.length : 0,
                  exams: Array.isArray(localSnap.data.exams) ? localSnap.data.exams.length : 0,
                  results: Array.isArray(localSnap.data.examResults) ? localSnap.data.examResults.length : 0,
                  note: serverLooksLikeDefaultSeed
                    ? 'ترحيل واستعادة تلقائية لقاعدة D1 (النسخة المحلية أحدث وأكمل)'
                    : 'دمج تلقائي لأحدث التعديلات المحلية إلى قاعدة D1'
                }).catch(() => {});
                window.dispatchEvent(new Event('refresh-center-data'));
                window.dispatchEvent(new Event('nagah_manual_remote_sync'));
                const refreshed = await api.getBackupData();
                if (refreshed && typeof refreshed === 'object') {
                  backupData = refreshed;
                }
              }
            } else if (!serverLooksLikeDefaultSeed) {
              bootMergedRef.current = true;
            }
          } catch {
            // Non-fatal: continue safely without wiping device backups
          }
        }

        // CRITICAL SAFETY GUARD: Never overwrite the user's laptop/browser vault with the 3-trainee default seed!
        if (isMinimalSeedBackup(backupData)) {
          return;
        }

        const hasData =
          (Array.isArray(backupData.trainees) && backupData.trainees.length > 0) ||
          (Array.isArray(backupData.exams) && backupData.exams.length > 0) ||
          (Array.isArray(backupData.courses) && backupData.courses.length > 0);
        if (!hasData) return;

        const res = await saveFullBackupToLaptop(backupData, false);
        if (res.skippedDowngrade) return;
        const savedAt = new Date().toISOString();

        // Non-blocking cloud mirror backup + student media inbox archiving to Google Drive (only when session OAuth token exists)
        GoogleDriveService.syncImmutableCloudMirrorBackup(backupData).catch(() => {});
        const activeToken =
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token') ||
          sessionStorage.getItem('token') ||
          localStorage.getItem('token');
        if (activeToken && GoogleDriveService.isConnected()) {
          GoogleDriveService.archivePendingMediaInboxItems({ Authorization: `Bearer ${activeToken}` }).catch(() => {});
        }

        if (res.savedToDiskBridge || res.savedToFolder) {
          try {
            const tok =
              sessionStorage.getItem('success_v7_token') ||
              localStorage.getItem('success_v7_token') ||
              sessionStorage.getItem('token') ||
              localStorage.getItem('token');
            let masterDevId = localStorage.getItem('nagah_master_device_id');
            if (!masterDevId) {
              masterDevId = 'MASTER-' + Math.random().toString(36).slice(2, 8).toUpperCase();
              localStorage.setItem('nagah_master_device_id', masterDevId);
            }
            if (tok) {
              fetch('/api/system/master-lease', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${tok}`
                },
                body: JSON.stringify({
                  masterDeviceId: masterDevId,
                  hostLabel: res.folderName || res.diskBridgeDir || user?.fullName || 'جهاز الماستر المحلي',
                  mode: 'local_gateway',
                  ttlMs: 300_000
                })
              }).catch(() => {});
            }
          } catch {}
        }

        if (!res.savedToDiskBridge && res.hasHandle && res.needsPermission) {
          armOneShotFolderReauth();
        } else if (res.savedToDiskBridge || res.savedToFolder) {
          reauthAttemptedRef.current = false;
          detachReauthListener();
        }

        try {
          const saveChannels: string[] = [];
          if (res.savedToDiskBridge) saveChannels.push('disk_bridge');
          if (res.savedToFolder) saveChannels.push('folder');
          if (res.savedToOpfs) saveChannels.push('opfs');
          if (res.savedToIndexedDb) saveChannels.push('indexeddb');
          await appendLocalBackupHistoryLog({
            action: 'save',
            source: saveChannels.join('+') || 'indexeddb',
            timestamp: savedAt,
            trainees: Array.isArray(backupData.trainees) ? backupData.trainees.length : 0,
            exams: Array.isArray(backupData.exams) ? backupData.exams.length : 0,
            results: Array.isArray(backupData.examResults) ? backupData.examResults.length : 0
          }).catch(() => {});

          localStorage.setItem(
            'nagah_auto_vault_meta',
            JSON.stringify({
              savedAt,
              lastRestoredAt: localStorage.getItem('last_local_restore_iso') || null,
              savedToDiskBridge: res.savedToDiskBridge,
              diskBridgeDir: res.diskBridgeDir || null,
              savedToFolder: res.savedToFolder,
              savedToOpfs: res.savedToOpfs,
              hasHandle: res.hasHandle,
              needsPermission: res.needsPermission,
              folderName: res.folderName || null,
              lastFolderSavedAt: res.folderSavedAt || null,
              exams: Array.isArray(backupData.exams) ? backupData.exams.length : 0,
              trainees: Array.isArray(backupData.trainees) ? backupData.trainees.length : 0,
              results: Array.isArray(backupData.examResults) ? backupData.examResults.length : 0
            })
          );
          if (res.savedToDiskBridge || res.savedToFolder) {
            localStorage.setItem(
              'last_local_backup_time',
              new Date(savedAt).toLocaleString('ar-EG', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            );
          }
          window.dispatchEvent(new Event('nagah-local-vault-updated'));
        } catch {}
        hasPendingMutationRef.current = false;
      } catch {
        // Silent background sync — never interrupts user workflow
      } finally {
        inFlightRef.current = false;
        if (queuedRef.current) {
          queuedRef.current = false;
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(() => {
            runSilentSyncAndSave(false, false);
          }, MUTATION_DEBOUNCE_MS);
        }
      }
    };

    const scheduleBackup = () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        runSilentSyncAndSave(false, false);
      }, MUTATION_DEBOUNCE_MS);
    };

    // 1. Reconcile device <-> server/cloud & save shortly after login/boot (delayed on preview hosts so initial render stays crisp)
    const isPreviewHost =
      typeof window !== 'undefined' &&
      (window.location.hostname.includes('ais-dev') || window.location.hostname.includes('ais-pre'));
    const bootTimer = setTimeout(() => {
      triggerBootOutboxDrain();
      runSilentSyncAndSave(true, true);
    }, isPreviewHost ? 8000 : 2500);

    // 2. Save automatically after every create/update/delete across the entire app
    const onDataMutated = () => {
      hasPendingMutationRef.current = true;
      scheduleBackup();
    };
    window.addEventListener('nagah-data-mutated', onDataMutated);

    const triggerKeepaliveServerSyncFlush = (reason: string) => {
      try {
        const tok =
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token') ||
          sessionStorage.getItem('token') ||
          localStorage.getItem('token');
        if (!tok) return;
        fetch('/api/sync/flush', {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tok}`
          },
          body: JSON.stringify({ reason, timeoutMs: 2500 })
        }).catch(() => {});
      } catch {}
    };

    // 3. Flush before logout, window blur, tab hide, or page close ONLY when there are unsaved local mutations
    let lastBlurFlushAt = 0;
    const onWindowBlur = () => {
      if (!hasPendingMutationRef.current) return;
      const now = Date.now();
      if (now - lastBlurFlushAt < 30000) return;
      lastBlurFlushAt = now;
      runSilentSyncAndSave(true, false);
      triggerKeepaliveServerSyncFlush('window_blur');
    };
    window.addEventListener('blur', onWindowBlur);

    const onBeforeLogout = () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (hasPendingMutationRef.current) {
        runSilentSyncAndSave(true, false);
        triggerKeepaliveServerSyncFlush('before_unload');
      }
    };
    window.addEventListener('nagah-before-logout', onBeforeLogout);
    window.addEventListener('pagehide', onBeforeLogout);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasPendingMutationRef.current) {
        const now = Date.now();
        if (now - lastBlurFlushAt < 30000) return;
        lastBlurFlushAt = now;
        runSilentSyncAndSave(true, false);
        triggerKeepaliveServerSyncFlush('visibility_hidden');
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // 4. Periodic background save (captures incoming student exam submissions, grades, etc.)
    const intervalId = setInterval(() => {
      runSilentSyncAndSave(false, false);
    }, AUTO_SAVE_INTERVAL_MS);

    return () => {
      isDisposed = true;
      clearTimeout(bootTimer);
      clearInterval(intervalId);
      detachReauthListener();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      window.removeEventListener('nagah-data-mutated', onDataMutated);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('nagah-before-logout', onBeforeLogout);
      window.removeEventListener('pagehide', onBeforeLogout);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isAuthenticated, user?.id, user?.role]);

  return null;
};
