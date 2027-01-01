import React, { useState, useEffect } from 'react';
import {
  Cloud,
  RefreshCw,
  X,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Pause,
  Play
} from 'lucide-react';
import { api } from '../services/api';

interface CloudQuotaMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

const COL_LABELS_AR: Record<string, string> = {
  trainee_points_delta: 'النقاط',
  pt_live_delta: 'سجل النقاط',
  certificates_live_delta: 'الشهادات',
  wall_live_delta: 'النجاح بوك',
  trainees_live_delta: 'الطلاب',
  attendance_live_delta: 'الحضور',
  grades_live_delta: 'الدرجات',
  trainees: 'ملف الطلاب',
  certificates: 'الشهادات',
  examResults: 'نتائج الاختبارات',
  attendance: 'الحضور',
  homeworkSubmissions: 'الواجبات',
  homework_status_live_delta: 'حالة الواجبات',
  payments: 'المدفوعات'
};

export const CloudQuotaMonitorModal: React.FC<CloudQuotaMonitorModalProps> = ({
  isOpen,
  onClose,
  showToast
}) => {
  const [quotaData, setQuotaData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [cloudSyncPaused, setCloudSyncPaused] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);

  const fetchQuotaStatus = async (forceRefresh = false) => {
    setIsLoading(true);
    try {
      const [data, pauseResp] = await Promise.all([
        api.getSystemQuotaStatus(forceRefresh),
        fetch('/api/sync/cloud-pause', {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token') || ''}`
          }
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      ]);
      setQuotaData(data);
      if (pauseResp && typeof pauseResp.paused === 'boolean') {
        setCloudSyncPaused(pauseResp.paused);
      }
    } catch {
      if (showToast) showToast('تعذر جلب حالة الكوتا', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePauseExternalCloudSync = async () => {
    const nextVal = !cloudSyncPaused;
    setTogglingPause(true);
    try {
      const resp = await fetch('/api/sync/cloud-pause', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token') || ''}`
        },
        body: JSON.stringify({ paused: nextVal })
      });
      const json = await resp.json().catch(() => null);
      if (resp.ok && json?.success) {
        setCloudSyncPaused(Boolean(json.paused));
        try {
          await (window as any).nagahDesktop?.saveConfig?.({ pauseExternalCloudSync: Boolean(json.paused) });
        } catch {}
        if (showToast) {
          showToast(
            json.message || (json.paused ? 'تم إيقاف المزامنة السحابية الخارجية' : 'تم استئناف المزامنة السحابية'),
            'info'
          );
        }
        fetchQuotaStatus(true);
      } else if (showToast) {
        showToast(json?.error || 'تعذر تغيير وضع المزامنة السحابية', 'error');
      }
    } catch {
      if (showToast) showToast('تعذر الاتصال بالخادم المحلي', 'error');
    } finally {
      setTogglingPause(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setShowDetails(false);
      fetchQuotaStatus(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const readsUsed = quotaData?.firestore?.readsToday || 0;
  const readsMax = quotaData?.firestore?.limits?.dailyReads || 50000;
  const readsPct = Math.min(100, Math.round((readsUsed / Math.max(1, readsMax)) * 100));

  const writesUsed = quotaData?.firestore?.writesToday || 0;
  const writesMax = quotaData?.firestore?.limits?.dailyWrites || 20000;
  const writesPct = Math.min(100, Math.round((writesUsed / Math.max(1, writesMax)) * 100));
  const peakPct = Math.max(readsPct, writesPct, Number(quotaData?.honestPressure?.effectivePeakPct || 0));
  const officialGcp = quotaData?.officialGcpFirestore;
  const localSync = quotaData?.localSyncAndStorage;
  const isOfficialFeed = officialGcp?.source === 'official_feed';

  const isFirestorePaused = Boolean(quotaData?.firestore?.circuitBreaker?.active);
  const resetAtCairo = quotaData?.firestore?.resetAtCairo || '10:00 ص';
  const resetHours = quotaData?.firestore?.resetCountdownHours ?? 0;
  const resetMins = quotaData?.firestore?.resetCountdownMinutes ?? 0;
  const remote = quotaData?.firestoreRemote;
  const localDb = quotaData?.localDbSummary;
  const consoleUrl =
    remote?.consoleUrl ||
    'https://console.firebase.google.com/project/booming-list-379600/firestore/databases/ai-studio-nagahms-44b6deb5-5b09-4e62-a58f-790b1ca94573/usage';
  const isLimitHit = isFirestorePaused || remote?.httpStatus === 429;

  // Cloudflare D1 (Primary)
  const d1 = quotaData?.cloudflareD1;
  const d1Enabled = Boolean(d1?.enabled);
  const d1ReadsUsed = Number(d1?.readsToday || 0);
  const d1ReadsMax = Number(d1?.limits?.dailyReads || 5_000_000);
  const d1ReadsPct = Math.min(100, Math.round((d1ReadsUsed / Math.max(1, d1ReadsMax)) * 100));
  const d1WritesUsed = Number(d1?.writesToday || 0);
  const d1WritesMax = Number(d1?.limits?.dailyWrites || 100_000);
  const d1WritesPct = Math.min(100, Math.round((d1WritesUsed / Math.max(1, d1WritesMax)) * 100));
  const d1ResetHours = d1?.resetCountdownHours ?? 0;
  const d1ResetMins = d1?.resetCountdownMinutes ?? 0;
  const d1StorageMB = Number(d1?.estimatedStorageMB || 0);
  const d1LocalFallbackBytes = Number(localDb?.totalBytes || 0);
  const d1EffectiveMB = d1StorageMB > 0 ? d1StorageMB : Number((d1LocalFallbackBytes / (1024 * 1024)).toFixed(2));
  const pendingOutbox = Number(localSync?.syncOutbox?.pending ?? 0);

  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[100090] bg-slate-950/15 flex items-center justify-center p-2.5"
      dir="rtl"
      onClick={onClose}
    >
      <div
        data-no-autofit="true"
        className="bg-white/98 dark:bg-slate-900/98 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-[540px] shadow-2xl text-[11px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ULTRA-COMPACT HEADER */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                isLimitHit
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
              مراقبة الكوتا
            </h3>
            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
              {isOfficialFeed ? 'GCP' : 'محلي'} • انتظار {pendingOutbox} • ذروة {peakPct}%
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => fetchQuotaStatus(true)}
              disabled={isLoading}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="تحديث"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
              title="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* COMPACT SIDE-BY-SIDE BODY (~half the previous height) */}
        <div className="p-2.5 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* 1) Cloudflare D1 Primary */}
            <div className="p-2 rounded-xl bg-orange-50/75 dark:bg-orange-950/25 border border-orange-200/80 dark:border-orange-800/50 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10.5px] font-black text-orange-800 dark:text-orange-300 truncate">
                  Cloudflare D1 <span className="font-bold opacity-75">• أساسية</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                    d1Enabled
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {d1Enabled ? 'متصلة' : 'محلي'}
                </span>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-600 dark:text-slate-300">قراءة</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                    {d1ReadsUsed.toLocaleString()} / {d1ReadsMax.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-orange-200/60 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-all ${d1ReadsPct > 85 ? 'bg-rose-500' : 'bg-orange-500'}`}
                    style={{ width: `${Math.max(d1ReadsUsed > 0 ? 2 : 0, d1ReadsPct)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-600 dark:text-slate-300">كتابة</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                    {d1WritesUsed.toLocaleString()} / {d1WritesMax.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-orange-200/60 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-all ${d1WritesPct > 85 ? 'bg-rose-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.max(d1WritesUsed > 0 ? 2 : 0, d1WritesPct)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[9px] text-slate-500 dark:text-slate-400 pt-0.5">
                <span>تجديد {d1?.resetAtCairo || '02:00 ص'} ({d1ResetHours}س {d1ResetMins}د)</span>
                <span className="font-mono tabular-nums">{d1EffectiveMB}MB / 5GB</span>
              </div>
            </div>

            {/* 2) Firebase Firestore Backup */}
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10.5px] font-black text-slate-800 dark:text-slate-100 truncate">
                  Firestore <span className="font-bold text-slate-500">• احتياطية</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                    isLimitHit
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : remote?.ok
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isLimitHit ? 'وصل للحد' : remote?.ok ? 'جاهزة' : (remote?.statusLabel || 'فحص')}
                </span>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-600 dark:text-slate-400">قراءة</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {readsUsed.toLocaleString()} / {readsMax.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-all ${readsPct > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    style={{ width: `${readsPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-600 dark:text-slate-400">كتابة</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {writesUsed.toLocaleString()} / {writesMax.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-all ${writesPct > 85 ? 'bg-rose-500' : 'bg-amber-500'}`}
                    style={{ width: `${writesPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[9px] text-slate-500 dark:text-slate-400 pt-0.5">
                <span>تجديد {resetAtCairo} ({resetHours}س {resetMins}د)</span>
                {remote?.lastRemoteWriteCairo && (
                  <span className="truncate font-mono">{remote.lastRemoteWriteCairo}</span>
                )}
              </div>
            </div>
          </div>

          {/* SINGLE COMPACT CONTROLS BAR */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
            <button
              type="button"
              disabled={togglingPause}
              onClick={handleTogglePauseExternalCloudSync}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-black transition-all cursor-pointer shrink-0 ${
                cloudSyncPaused
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
              title="إيقاف أو استئناف المزامنة السحابية الخارجية لحماية الكوتا"
            >
              {cloudSyncPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{togglingPause ? '...' : cloudSyncPaused ? 'استئناف السحابة' : 'إيقاف السحابة مؤقتاً'}</span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={consoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span>لوحة Firebase</span>
              </a>

              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10px] cursor-pointer"
              >
                <span>تفاصيل</span>
                {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {/* COMPACT 2-COLUMN COLLAPSIBLE DETAILS */}
          {showDetails && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[9.5px] max-h-44 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">حصة المعمل</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {quotaData?.firestore?.labPolicy?.dailyWriteLimit ?? 0}% LAN
                  </span>
                </div>
                {quotaData?.firestore?.studentQuotaSummary && (
                  <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <span className="font-bold text-slate-600 dark:text-slate-300">لكل طالب</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                      {quotaData.firestore.studentQuotaSummary.perStudentDailyWrites}/يوم
                    </span>
                  </div>
                )}
                {localDb?.totalKB > 0 && (
                  <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <span className="font-bold text-slate-600 dark:text-slate-300">المحلي</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">{localDb.totalKB}KB</span>
                  </div>
                )}
              </div>

              {Array.isArray(quotaData?.firestore?.priorityTiers) && quotaData.firestore.priorityTiers.length > 0 && (
                <div className="grid grid-cols-2 gap-1">
                  {quotaData.firestore.priorityTiers.map((t: any) => (
                    <div
                      key={t.tier}
                      className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                      title={t.policyAr}
                    >
                      <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                        {t.labelAr} ({t.sharePct}%)
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono shrink-0 tabular-nums">
                        {t.usedWrites}/{t.allocatedWrites}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {Array.isArray(remote?.recentCollections) && remote.recentCollections.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                  {remote.recentCollections.slice(0, 4).map((c: any) => (
                    <div
                      key={c.name}
                      className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                    >
                      <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                        {COL_LABELS_AR[c.name] || c.name}
                      </span>
                      <span className="text-slate-400 font-mono shrink-0">{c.updatedAtCairo}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
