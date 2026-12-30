import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Database, Download, Gauge, HardDrive, Lock, RefreshCw, RotateCcw, Send, ShieldCheck, Trash2, Wifi, X } from 'lucide-react';
import {
  getQuotaGatewayConfig,
  saveQuotaGatewayConfig,
  getQuotaOutboxSummary,
  drainQuotaOutbox,
  clearSyncedOutbox,
  QuotaGatewayConfig,
  QuotaOutboxSummary
} from '../../services/quotaGatewayService';
import {
  getDualBackupStatus,
  exportFullBackupJson,
  DualBackupStatusSummary
} from '../../utils/autoDualBackupVault';
import { GoogleDriveService } from '../../services/googleDrive';

interface LabCacheAndQuotaModalProps {
  isOpen: boolean;
  onClose: () => void;
  wsConnected: boolean;
  wsLatencyMs: number | null;
  onlineCount: number;
  getAuthHeaders: () => Record<string, string>;
  onResetLab: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const LabCacheAndQuotaModal: React.FC<LabCacheAndQuotaModalProps> = ({
  isOpen,
  onClose,
  wsConnected,
  wsLatencyMs,
  onlineCount,
  getAuthHeaders,
  onResetLab,
  onShowToast
}) => {
  const [quotaData, setQuotaData] = useState<any>(null);
  const [loadingQuota, setLoadingQuota] = useState(false);
  const [lanPingMs, setLanPingMs] = useState<number | null>(null);
  const [testingPing, setTestingPing] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [gwConfig, setGwConfig] = useState<QuotaGatewayConfig>(() => getQuotaGatewayConfig());
  const [outboxSummary, setOutboxSummary] = useState<QuotaOutboxSummary>(() => getQuotaOutboxSummary());
  const [backupStatus, setBackupStatus] = useState<DualBackupStatusSummary>(() => getDualBackupStatus());
  const [driveMirrorMeta, setDriveMirrorMeta] = useState<{
    connected: boolean;
    syncedAt: string | null;
    fileName: string | null;
  }>(() => ({ connected: false, syncedAt: null, fileName: null }));
  const [drainingOutbox, setDrainingOutbox] = useState(false);

  const refreshTripleBackupState = useCallback(() => {
    setGwConfig(getQuotaGatewayConfig());
    setOutboxSummary(getQuotaOutboxSummary());
    setBackupStatus(getDualBackupStatus());
    try {
      const raw = window.localStorage.getItem('nagah_drive_last_mirror_meta');
      const parsed = raw ? JSON.parse(raw) : null;
      setDriveMirrorMeta({
        connected: GoogleDriveService.isConnected(),
        syncedAt: parsed?.syncedAt || null,
        fileName: parsed?.fileName || null
      });
    } catch {
      setDriveMirrorMeta({ connected: GoogleDriveService.isConnected(), syncedAt: null, fileName: null });
    }
  }, []);

  const isElectronApp = typeof window !== 'undefined' && Boolean((window as any).nagahDesktop);

  const fetchQuotaStatus = useCallback(
    async (fresh = false) => {
      setLoadingQuota(true);
      try {
        const res = await fetch(`/api/system/quota-status${fresh ? '?fresh=true' : ''}`, {
          headers: getAuthHeaders()
        });
        if (res.ok) {
          const json = await res.json();
          setQuotaData(json);
        }
      } catch {
        // silent
      } finally {
        setLoadingQuota(false);
      }
    },
    [getAuthHeaders]
  );

  const runLanSpeedCheck = useCallback(async () => {
    setTestingPing(true);
    try {
      const start = performance.now();
      const res = await fetch('/api/health', { cache: 'no-store' });
      const end = performance.now();
      if (res.ok) {
        setLanPingMs(Math.max(1, Math.round(end - start)));
      }
    } catch {
      setLanPingMs(null);
    } finally {
      setTestingPing(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fetchQuotaStatus(false);
    runLanSpeedCheck();
    refreshTripleBackupState();
    const onVaultUpdated = () => refreshTripleBackupState();
    window.addEventListener('nagah-local-vault-updated', onVaultUpdated);
    return () => window.removeEventListener('nagah-local-vault-updated', onVaultUpdated);
  }, [isOpen, fetchQuotaStatus, runLanSpeedCheck, refreshTripleBackupState]);

  const handleUpdateGwConfig = (patch: Partial<QuotaGatewayConfig>) => {
    const next = saveQuotaGatewayConfig(patch);
    setGwConfig(next);
  };

  const handleDrainOutbox = async () => {
    setDrainingOutbox(true);
    try {
      const res = await drainQuotaOutbox(getAuthHeaders(), { force: false });
      clearSyncedOutbox();
      setOutboxSummary(getQuotaOutboxSummary());
      if (res.skippedReason?.startsWith('reserve_protected')) {
        onShowToast('ØªÙ… Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ø±ÙØ¹ Ù„Ø­Ù…Ø§ÙŠØ© Ù‡Ø§Ù…Ø´ Ø§Ù„Ø£Ù…Ø§Ù† Ø§Ù„ÙŠÙˆÙ…ÙŠ Ù„Ù„ÙƒÙˆØªØ§ â€” Ø³ÙŠÙØ³ØªÙƒÙ…Ù„ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¹Ù†Ø¯ ØªÙˆÙØ± Ù…Ø³Ø§Ø­Ø©.', 'info');
      } else if (res.skippedReason === 'offline') {
        onShowToast('Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø§ØªØµØ§Ù„ Ø¥Ù†ØªØ±Ù†Øª Ø­Ø§Ù„ÙŠØ§Ù‹ â€” Ø§Ù„Ø·Ù„Ø¨Ø§Øª Ù…Ø­ÙÙˆØ¸Ø© Ù…Ø­Ù„ÙŠØ§Ù‹ Ø¨Ø£Ù…Ø§Ù†.', 'info');
      } else if (res.flushed > 0) {
        onShowToast(`ØªÙ… Ø±ÙØ¹ ${res.flushed} Ø¹Ù†ØµØ± Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªØ¨Ù‚Ù‘Ù‰ ${res.remaining} ÙÙŠ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø±.`, 'success');
      } else {
        onShowToast('Ù„Ø§ ØªÙˆØ¬Ø¯ Ø·Ù„Ø¨Ø§Øª Ù…Ø¹Ù„Ù‘Ù‚Ø© ÙÙŠ Ø·Ø§Ø¨ÙˆØ± Ø§Ù„ÙƒÙˆØªØ§ Ø­Ø§Ù„ÙŠØ§Ù‹.', 'info');
      }
    } finally {
      setDrainingOutbox(false);
    }
  };

  const handleExportBackup = () => {
    const ok = exportFullBackupJson();
    if (ok) {
      onShowToast('ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ù†Ø³Ø®Ø© Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© ÙƒØ§Ù…Ù„Ø© (Ù…Ø§Ù„ÙŠØ© + Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª + Ù†ØªØ§Ø¦Ø¬) Ø¨Ù†Ø¬Ø§Ø­.', 'success');
    } else {
      onShowToast('ØªØ¹Ø°Ø± ØªØ¬Ù‡ÙŠØ² Ù…Ù„Ù Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ©.', 'error');
    }
  };

  const formatBackupTime = (iso: string | null) => {
    if (!iso) return 'Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø£ÙˆÙ„ ØªØ­Ù…ÙŠÙ„';
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16);
    }
  };

  if (!isOpen) return null;

  const handleSafeCacheClear = async () => {
    setClearingCache(true);
    try {
      // 1. Unregister Service Workers & clean Browser CacheStorage while KEEPING auth tokens & login sessions!
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
      if ('caches' in window) {
        const keys = await caches.keys().catch(() => []);
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
      // 2. Clean stale transient lab cache keys ONLY (preserve auth tokens & permanent user prefs)
      const transientPrefixes = ['nagah_cached_view_', 'nagah_temp_preview_'];
      try {
        Object.keys(localStorage).forEach((k) => {
          if (transientPrefixes.some((p) => k.startsWith(p))) {
            localStorage.removeItem(k);
          }
        });
      } catch {}
      // 3. If running inside Windows Electron .exe, clear Chromium HTTP cache too without touching nagah-data or tokens
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge?.clearCache) {
        await desktopBridge.clearCache({ reload: false });
      }
      onShowToast('ØªÙ… ØªÙ†Ø¸ÙŠÙ Ø§Ù„ÙƒØ§Ø´ Ø§Ù„Ù…Ø¤Ù‚Øª Ø¨Ø£Ù…Ø§Ù† Ù…Ø¹ Ø§Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø¯Ø®ÙˆÙ„Ùƒ ÙˆØ¨ÙŠØ§Ù†Ø§ØªÙƒ! âœ¨', 'success');
      await runLanSpeedCheck();
    } catch {
      onShowToast('Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªÙ†Ø¸ÙŠÙ Ø§Ù„ÙƒØ§Ø´.', 'error');
    } finally {
      setClearingCache(false);
    }
  };

  const fsInfo = quotaData?.firestore;
  const fsRemote = quotaData?.firestoreRemote;
  const aiInfo = quotaData?.geminiAi;
  const vercelHost = typeof window !== 'undefined' && /(^|\.)Cloud\.app$/i.test(window.location.hostname || '');

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Ù…Ø±ÙƒØ² ØµÙŠØ§Ù†Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Â· Ø§Ù„Ø³Ø±Ø¹Ø© ÙˆØ§Ù„ÙƒØ§Ø´ ÙˆØ­Ù…Ø§ÙŠØ© Ø§Ù„ÙƒÙˆØªØ§
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ø§Ù„Ø¨ÙŠØ¦Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©: {isElectronApp ? 'ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„ÙˆÙŠÙ†Ø¯ÙˆØ² Ø§Ù„Ù…Ø­Ù„ÙŠ (.exe)' : vercelHost ? 'Ø³Ø­Ø§Ø¨ÙŠ (Cloud)' : 'Ø³ÙŠØ±ÙØ± Ù…Ø­Ù„ÙŠ / Ø´Ø¨ÙƒØ© Ø§Ù„Ø³Ù†ØªØ± (LAN)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Speed & Live WS Health */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
              <Wifi className="w-3.5 h-3.5 text-emerald-500" />
              <span>Ø¨Ø« Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±</span>
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
              {wsConnected ? `Ù…ØªØµÙ„ (${wsLatencyMs ?? '--'}ms)` : 'Ø§Ø­ØªÙŠØ§Ø·ÙŠ HTTP'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-indigo-500" />
              <span>Ø³Ø±Ø¹Ø© Ø§Ø³ØªØ¬Ø§Ø¨Ø© Ø§Ù„Ø³ÙŠØ±ÙØ±</span>
            </div>
            <div className="text-sm font-black text-indigo-600 dark:text-indigo-300 font-mono tabular-nums mt-1">
              {testingPing ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„ÙØ­Øµ...' : lanPingMs !== null ? `${lanPingMs} ms` : '--'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
              <Activity className="w-3.5 h-3.5 text-amber-500" />
              <span>Ø§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…ØªØµÙ„ÙˆÙ†</span>
            </div>
            <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums mt-1">
              {onlineCount} Ø¬Ù‡Ø§Ø²
            </div>
          </div>
        </div>

        {/* Quota Guard Status */}
        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-500/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900 dark:text-emerald-200">
              <Database className="w-4 h-4" />
              <span>Ø­Ø§Ù„Ø© Ø§Ù„ÙƒÙˆØªØ§ (Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„ÙŠÙˆÙ…ÙŠ = 0% Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø­Ù„ÙŠ)</span>
            </div>
            <button
              type="button"
              onClick={() => fetchQuotaStatus(true)}
              disabled={loadingQuota}
              className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loadingQuota ? 'animate-spin' : ''}`} />
              <span>ØªØ­Ø¯ÙŠØ«</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-white dark:bg-slate-900/90 border border-emerald-200/70 dark:border-slate-800 rounded-lg p-2">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">Ù‚Ø±Ø§Ø¡Ø§Øª Firestore</div>
              <div className="font-mono font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {fsInfo?.readsCountToday ?? 'â€”'}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900/90 border border-emerald-200/70 dark:border-slate-800 rounded-lg p-2">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">ÙƒØªØ§Ø¨Ø§Øª Firestore</div>
              <div className="font-mono font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {fsInfo?.writesCountToday ?? 'â€”'}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900/90 border border-emerald-200/70 dark:border-slate-800 rounded-lg p-2 col-span-2 sm:col-span-1">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">Ø·Ù„Ø¨Ø§Øª Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ</div>
              <div className="font-mono font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {aiInfo?.callsToday ?? 0}
              </div>
            </div>
          </div>

          {fsRemote && (
            <div
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border ${
                fsRemote.rateLimited
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-600/50 text-amber-800 dark:text-amber-200'
                  : 'bg-white/80 dark:bg-slate-900/80 border-emerald-200/80 dark:border-slate-800 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              {fsRemote.statusLabel || (fsRemote.rateLimited ? 'ÙˆØµÙ„ Ù„Ù„Ø­Ø¯ Ø§Ù„ÙŠÙˆÙ…ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ø³Ø­Ø§Ø¨Ø© â€” Ø§Ù„Ø¹Ù…Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠ LAN Ù…Ø³ØªÙ…Ø± Ø¨Ù„Ø§ ØªÙˆÙ‚Ù' : 'Ø§ØªØµØ§Ù„ Ø§Ù„Ø³Ø­Ø§Ø¨Ø© Ù…Ø³ØªÙ‚Ø±')}
            </div>
          )}
        </div>

        {/* Smart Quota Security Gateway */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
              <Lock className="w-4 h-4 text-indigo-500" />
              <span>Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø£Ù…Ø§Ù† Ù„ØªÙˆØ²ÙŠØ¹ Ø§Ù„ÙƒÙˆØªØ§</span>
            </div>
            {outboxSummary.isFridayCatchupDay && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                ÙŠÙˆÙ… Ø§Ù„Ø¬Ù…Ø¹Ø© â€” ØªÙØ±ÙŠØº Ø¢Ù…Ù† Ù„Ù„Ù…ØªØ±Ø§ÙƒÙ…
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                <span>Ø­Ø¯ Ø§Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„ÙŠÙˆÙ…ÙŠ</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400">{gwConfig.dailyCloudBudgetPct}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={90}
                step={5}
                value={gwConfig.dailyCloudBudgetPct}
                onChange={(e) => handleUpdateGwConfig({ dailyCloudBudgetPct: Number(e.target.value) })}
                className="w-full mt-1.5 accent-indigo-600 cursor-pointer"
              />
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                Ù‡Ø§Ù…Ø´ Ø£Ù…Ø§Ù† Ù…Ø­Ø¬ÙˆØ²: <span className="font-bold font-mono">{gwConfig.reserveBufferPct}%</span> Ù„Ù„Ø·ÙˆØ§Ø±Ø¦
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-1.5">
              <label className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Ø§Ø³ØªÙƒÙ…Ø§Ù„ Ø§Ù„Ù…ØªØ±Ø§ÙƒÙ… ÙŠÙˆÙ… Ø§Ù„Ø¬Ù…Ø¹Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹</span>
                <input
                  type="checkbox"
                  checked={gwConfig.fridayCatchupEnabled}
                  onChange={(e) => handleUpdateGwConfig({ fridayCatchupEnabled: e.target.checked })}
                  className="accent-emerald-600 w-3.5 h-3.5"
                />
              </label>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  ÙÙŠ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø±: <strong className="font-mono text-slate-900 dark:text-white">{outboxSummary.pendingCount}</strong> ({outboxSummary.totalPendingKB} KB)
                </span>
                <button
                  type="button"
                  onClick={handleDrainOutbox}
                  disabled={drainingOutbox}
                  className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3 h-3" />
                  <span>{drainingOutbox ? 'Ø¬Ø§Ø±ÙŠ...' : 'ØªÙØ±ÙŠØº Ø¢Ù…Ù† Ø§Ù„Ø¢Ù†'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Automatic Triple Backup Vault */}
        <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700/40 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-900 dark:text-amber-200">
              <HardDrive className="w-4 h-4" />
              <span>Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ Ø§Ù„Ø«Ù„Ø§Ø«ÙŠ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ (Ø§Ù„Ù…Ø­Ù„ÙŠ â†” Google Drive â†” Ø§Ù„Ø³Ø­Ø§Ø¨Ø©)</span>
            </div>
            <button
              type="button"
              onClick={handleExportBackup}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[10px] font-black text-amber-800 dark:text-amber-200 flex items-center gap-1 cursor-pointer hover:bg-amber-100/70"
            >
              <Download className="w-3 h-3" />
              <span>ØªÙ†Ø²ÙŠÙ„ Ù†Ø³Ø®Ø© ÙƒØ§Ù…Ù„Ø© JSON</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
            <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800">
              <div className="font-black text-slate-700 dark:text-slate-200">Ø§Ù„Ù…Ø§Ù„ÙŠØ© ({backupStatus.finance.itemCount})</div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">{formatBackupTime(backupStatus.finance.updatedAt)}</div>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800">
              <div className="font-black text-slate-700 dark:text-slate-200">Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª ({backupStatus.exams.itemCount})</div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">{formatBackupTime(backupStatus.exams.updatedAt)}</div>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800">
              <div className="font-black text-slate-700 dark:text-slate-200">Ø§Ù„Ù†ØªØ§Ø¦Ø¬ ({backupStatus.results.itemCount})</div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">{formatBackupTime(backupStatus.results.updatedAt)}</div>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-800/60">
              <div className="font-black text-sky-800 dark:text-sky-300">
                Google Drive {driveMirrorMeta.connected ? 'âœ“' : 'â—‹'}
              </div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5 truncate" title={driveMirrorMeta.fileName || ''}>
                {driveMirrorMeta.syncedAt
                  ? formatBackupTime(driveMirrorMeta.syncedAt)
                  : driveMirrorMeta.connected
                    ? 'Ù…ØªØµÙ„ â€” Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø©'
                    : 'Ø§Ø±Ø¨Ø· Drive Ù…Ù† Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª'}
              </div>
            </div>
          </div>
          <p className="text-[10px] text-amber-800/80 dark:text-amber-300/80 font-medium">
            {backupStatus.desktopFolderConnected
              ? 'Ù…ØªØµÙ„ Ø¨Ù…Ø¬Ù„Ø¯ Ø§Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø­Ù„ÙŠ â€” ÙŠØªÙ… Ø­ÙØ¸ Ù†Ø³Ø®Ø© ØµØ§Ù…ØªØ© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙÙŠ Ù†Ø¬Ø§Ø­/Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©/Ø§Ù„Ù†Ø³Ø®_Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© ÙˆÙ…Ø±Ø§ÙŠØªÙ‡Ø§ Ù„Ù€ Google Drive.'
              : 'ÙŠØªÙ… Ø§Ù„Ø­ÙØ¸ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙÙŠ Ø®Ø²Ù†Ø© Ø§Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø­Ù„ÙŠØ© Ø¯ÙˆÙ† ØªØ¯Ø®Ù„ØŒ ÙˆÙ…Ø±Ø§ÙŠØ© Ø§Ù„Ù†Ø³Ø®Ø© Ù„Ù€ Google Drive ÙÙˆØ± Ø±Ø¨Ø· Ø­Ø³Ø§Ø¨ÙƒØŒ Ù…Ø¹ Ø·Ø§Ø¨ÙˆØ± Ø£Ù…Ø§Ù† Ø³Ø­Ø§Ø¨ÙŠ Ø¹Ù†Ø¯ Ø§Ù†Ù‚Ø·Ø§Ø¹ Ø§Ù„Ù†Øª.'}
          </p>
        </div>

        {/* Maintenance Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={handleSafeCacheClear}
            disabled={clearingCache}
            className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{clearingCache ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªÙ†Ø¸ÙŠÙ...' : 'ØªÙ†Ø¸ÙŠÙ Ø§Ù„ÙƒØ§Ø´ Ø¨Ø£Ù…Ø§Ù†'}</span>
          </button>

          <button
            type="button"
            onClick={runLanSpeedCheck}
            disabled={testingPing}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Gauge className="w-3.5 h-3.5 text-indigo-500" />
            <span>ÙØ­Øµ Ø§Ù„Ø³Ø±Ø¹Ø© Ø§Ù„Ø¢Ù†</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onResetLab();
            }}
            className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-700/50 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ØªÙØ±ÙŠØº Ø§Ù„Ù…Ø¹Ù…Ù„</span>
          </button>
        </div>
      </div>
    </div>
  );
};
