import React, { useState, useEffect } from 'react';
import {
  Cloud,
  RefreshCw,
  X,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertTriangle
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
        // Also persist to Electron desktop config if available
        try {
          await (window as any).nagahDesktop?.saveConfig?.({ pauseExternalCloudSync: Boolean(json.paused) });
        } catch {}
        if (showToast) showToast(json.message || (json.paused ? 'تم إيقاف المزامنة السحابية الخارجية' : 'تم استئناف المزامنة السحابية'), 'info');
        fetchQuotaStatus(true);
      } else {
        if (showToast) showToast(json?.error || 'تعذر تغيير وضع المزامنة السحابية', 'error');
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
  const isLocalZero = readsUsed === 0 && writesUsed === 0;

  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[150] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3"
      dir="rtl"
      onClick={onClose}
    >
      <div
        data-no-autofit="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm shadow-2xl text-xs overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* COMPACT HEADER */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                isLimitHit
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60'
              }`}
            >
              <Cloud className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <h3 className="text-[13px] font-black text-slate-800 dark:text-slate-100">
                كوتا Firestore
              </h3>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                تجديد يومي {resetAtCairo} ({resetHours}س {resetMins}د)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fetchQuotaStatus(true)}
              disabled={isLoading}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="تحديث"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
              title="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* COMPACT BODY */}
        <div className="p-3.5 space-y-2.5">
          {/* Status Row */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                isLimitHit
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : remote?.ok
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isLimitHit ? 'وصل للحد اليومي (يعمل محلياً)' : remote?.ok ? 'متصل ويعمل' : (remote?.statusLabel || 'جاري الفحص...')}
            </span>
            {remote?.lastRemoteWriteCairo && (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                آخر كتابة: <strong className="text-slate-700 dark:text-slate-200">{remote.lastRemoteWriteCairo}</strong>
              </span>
            )}
          </div>

          {/* Reads & Writes Bars */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 space-y-2">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-400">القراءات (هذه النسخة)</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {readsUsed.toLocaleString()} / {readsMax.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className={`h-full transition-all ${readsPct > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${readsPct}%` }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-400">الكتابات (هذه النسخة)</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {writesUsed.toLocaleString()} / {writesMax.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className={`h-full transition-all ${writesPct > 85 ? 'bg-rose-500' : 'bg-amber-500'}`} style={{ width: `${writesPct}%` }} />
              </div>
            </div>
          </div>

          {/* Pause External Cloud Sync Toggle (Local-First Protection) */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                إيقاف المزامنة السحابية الخارجية مؤقتاً
              </div>
              <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                {cloudSyncPaused
                  ? 'مفعّل — الحفظ محلياً + syncOutbox فقط بدون استهلاك كوتا خارجية'
                  : 'توقف الطلبات الخارجية عند توقف Cloud أو للحفاظ على الكوتا'}
              </div>
            </div>
            <button
              type="button"
              disabled={togglingPause}
              onClick={handleTogglePauseExternalCloudSync}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all shrink-0 cursor-pointer ${
                cloudSyncPaused
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100'
              }`}
            >
              {togglingPause ? '...' : cloudSyncPaused ? 'موقوفة ⏸' : 'تفعيل الإيقاف'}
            </button>
          </div>

          {/* Official Feed vs Internal Counter + Local Sync Outbox Telemetry */}
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
              <div className="text-slate-500 dark:text-slate-400">مصدر القياس</div>
              <div className={`font-black mt-0.5 ${isOfficialFeed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>
                {isOfficialFeed ? 'Official Feed (GCP)' : 'Internal Counter'}
              </div>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
              <div className="text-slate-500 dark:text-slate-400">طابور syncOutbox</div>
              <div className="font-mono font-black text-slate-800 dark:text-slate-100 mt-0.5">
                {localSync?.syncOutbox?.pending ?? 0} قيد الانتظار • {peakPct}% ذروة
              </div>
            </div>
          </div>

          {/* Honest Combined Usage Note */}
          <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-[10px] text-amber-800 dark:text-amber-300 leading-relaxed">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              {isLocalZero
                ? 'هذه النسخة تعمل في الوضع المحلي أو أعيد تشغيلها؛ الاستهلاك الفعلي المجمّع (وضع السحابة + المحلي) يظهر في لوحة Firebase.'
                : 'العداد أعلاه لهذه النسخة فقط. الإجمالي المجمّع لكل الروابط داخل لوحة Firebase.'}
            </span>
          </div>

          {/* Actions Row */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <a
              href={consoleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>لوحة Firebase الرسمية</span>
            </a>

            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10.5px] cursor-pointer"
            >
              <span>تفاصيل</span>
              {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>

          {/* Collapsible Brief Details */}
          {showDetails && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-[10px]">
              <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">حصة المعمل السحابية</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {quotaData?.firestore?.labPolicy?.dailyWriteLimit ?? 0}% (محلي LAN فقط)
                </span>
              </div>

              {quotaData?.firestore?.studentQuotaSummary && (
                <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="font-bold text-slate-600 dark:text-slate-300">ميزانية الطالب اليومية</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                    {quotaData.firestore.studentQuotaSummary.perStudentDailyWrites} عملية/يوم
                  </span>
                </div>
              )}

              {Array.isArray(quotaData?.firestore?.priorityTiers) && quotaData.firestore.priorityTiers.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-slate-500 dark:text-slate-400">توزيع الكوتا اليومي بالأولويات (24 ساعة)</div>
                  <div className="space-y-1">
                    {quotaData.firestore.priorityTiers.map((t: any) => (
                      <div
                        key={t.tier}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                        title={t.policyAr}
                      >
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                          {t.labelAr} ({t.sharePct}%)
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono shrink-0 tabular-nums">
                          {t.usedWrites} / {t.allocatedWrites}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(quotaData?.firestore?.groupQuotas) && quotaData.firestore.groupQuotas.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-slate-500 dark:text-slate-400">أعلى المجموعات (اليوم)</div>
                  <div className="space-y-1">
                    {quotaData.firestore.groupQuotas.slice(0, 3).map((g: any) => (
                      <div
                        key={g.groupId}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                      >
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate">{g.groupName}</span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono shrink-0 tabular-nums">
                          {g.usedWrites} / {g.allocatedWrites}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(remote?.recentCollections) && remote.recentCollections.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-slate-500 dark:text-slate-400">آخر تحديثات السحابة</div>
                  <div className="grid grid-cols-2 gap-1">
                    {remote.recentCollections.slice(0, 4).map((c: any) => (
                      <div
                        key={c.name}
                        className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                      >
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                          {COL_LABELS_AR[c.name] || c.name}
                        </span>
                        <span className="text-slate-400 font-mono shrink-0">{c.updatedAtCairo}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {localDb?.totalKB > 0 && (
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pt-1">
                  <span>حجم القاعدة المحلية</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{localDb.totalKB} KB</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
