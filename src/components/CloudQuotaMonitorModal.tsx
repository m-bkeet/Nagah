import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Server,
  Copy,
  RefreshCw,
  X,
  Flame,
  Share2,
  Sparkles,
  Globe,
  Database,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { api } from '../services/api';

interface CloudQuotaMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

const COL_LABELS_AR: Record<string, string> = {
  trainee_points_delta: 'تحديث النقاط (دلتا)',
  pt_live_delta: 'سجل النقاط (دلتا)',
  certificates_live_delta: 'الشهادات (دلتا)',
  wall_live_delta: 'النجاح بوك (دلتا)',
  trainees_live_delta: 'ملفات الطلاب (دلتا)',
  attendance_live_delta: 'الحضور (دلتا)',
  grades_live_delta: 'الدرجات (دلتا)',
  trainees: 'ملف الطلاب الكامل',
  certificates: 'ملف الشهادات الكامل',
  groups: 'المجموعات',
  trainers: 'المدربون',
  courses: 'الدورات',
  examResults: 'نتائج الاختبارات',
  attendance: 'الحضور',
  homeworkSubmissions: 'الواجبات',
  payments: 'المدفوعات',
  pointTransactions: 'حركات النقاط',
  auditLogs: 'سجل العمليات'
};

export const CloudQuotaMonitorModal: React.FC<CloudQuotaMonitorModalProps> = ({
  isOpen,
  onClose,
  showToast
}) => {
  const [quotaData, setQuotaData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchQuotaStatus = async (forceRefresh = false) => {
    setIsLoading(true);
    try {
      const data = await api.getSystemQuotaStatus(forceRefresh);
      setQuotaData(data);
    } catch {
      if (showToast) showToast('تعذر جلب حالة الكوتا', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchQuotaStatus(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const cloudRunUrl =
    quotaData?.liveMirrors?.cloudRunProduction ||
    'https://ais-pre-7wkppak7c63am6ebvulppu-481160813332.europe-west2.run.app';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(cloudRunUrl).catch(() => {});
    setCopiedLink(true);
    if (showToast) showToast('تم نسخ الرابط المباشر للطلاب', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`رابط منصة مركز النجاح المباشر:\n${cloudRunUrl}`);
    const link = document.createElement('a');
    link.href = `https://wa.me/?text=${text}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const readsUsed = quotaData?.firestore?.readsToday || 0;
  const readsMax = quotaData?.firestore?.limits?.dailyReads || 50000;
  const readsPct = Math.min(100, Math.round((readsUsed / Math.max(1, readsMax)) * 100));

  const writesUsed = quotaData?.firestore?.writesToday || 0;
  const writesMax = quotaData?.firestore?.limits?.dailyWrites || 40000;
  const writesPct = Math.min(100, Math.round((writesUsed / Math.max(1, writesMax)) * 100));

  const isFirestorePaused = Boolean(quotaData?.firestore?.circuitBreaker?.active);
  const resetAtCairo = quotaData?.firestore?.resetAtCairo || '10:00 ص بتوقيت القاهرة';
  const resetHours = quotaData?.firestore?.resetCountdownHours ?? 0;
  const resetMins = quotaData?.firestore?.resetCountdownMinutes ?? 0;
  const partitions: any[] = Array.isArray(quotaData?.firestore?.partitions) ? quotaData.firestore.partitions : [];

  const remote = quotaData?.firestoreRemote;
  const localDb = quotaData?.localDbSummary;
  const vercelConnected = Boolean(quotaData?.vercel?.connected);
  const vercelMetrics = quotaData?.vercel?.metrics || {};
  const consoleUrl =
    remote?.consoleUrl ||
    'https://console.firebase.google.com/project/booming-list-379600/firestore/databases/ai-studio-nagahms-44b6deb5-5b09-4e62-a58f-790b1ca94573/usage';

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[90dvh] shadow-2xl text-xs flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                isFirestorePaused || remote?.httpStatus === 429
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/50'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50'
              }`}
            >
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
                مراقبة الكوتا والتقرير الفعلي
              </h3>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                تتجدد يومياً {resetAtCairo} ({resetHours}س {resetMins}د متبقية)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fetchQuotaStatus(true)}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
              title="فحص لحظي"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          {/* LIVE REMOTE FIRESTORE CHECK */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="flex items-center gap-1.5 font-black text-slate-800 dark:text-slate-200">
                <Flame className={`w-4 h-4 ${remote?.ok === false ? 'text-rose-500' : 'text-emerald-500'}`} />
                <span>فحص Firestore الحي</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  remote?.ok
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {remote?.statusLabel || 'جاري الفحص...'}
              </span>
            </div>

            {remote?.lastRemoteWriteCairo && (
              <div className="text-[10.5px] text-slate-600 dark:text-slate-300">
                آخر كتابة فعلية على السحابة: <strong className="text-slate-900 dark:text-white">{remote.lastRemoteWriteCairo}</strong>
              </div>
            )}

            {Array.isArray(remote?.recentCollections) && remote.recentCollections.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {remote.recentCollections.slice(0, 6).map((c: any) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 text-[10px]"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                      {COL_LABELS_AR[c.name] || c.name}
                    </span>
                    <span className="text-slate-400 font-mono shrink-0">{c.updatedAtCairo}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Local Container Counters */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-400">قراءات هذه النسخة اليوم (4KB/وحدة)</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {readsUsed.toLocaleString()} / {readsMax.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className={`h-full ${readsPct > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${readsPct}%` }} />
              </div>

              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-400">كتابات هذه النسخة اليوم</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {writesUsed.toLocaleString()} / {writesMax.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className={`h-full ${writesPct > 85 ? 'bg-rose-500' : 'bg-amber-500'}`} style={{ width: `${writesPct}%` }} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <span className="text-[9.5px] text-slate-500 dark:text-slate-400">
                المجموع الرسمي المجمّع لجميع الروابط (التطوير + المشترك + فيرسيل + نتلايفاي) يظهر داخل لوحة Google:
              </span>
              <a
                href={consoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] shrink-0"
              >
                <ExternalLink className="w-3 h-3" />
                <span>لوحة Firebase</span>
              </a>
            </div>
          </div>

          {/* 9 QUOTA PARTITIONS */}
          {partitions.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>تقسيم الكوتا حسب الأولوية (محمي / مرن)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {partitions.map((p: any) => (
                  <div
                    key={p.domain}
                    className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                        {p.protected ? '🛡️' : '⚡'} {p.labelAr}
                      </span>
                      <span className="font-mono text-slate-500 shrink-0">
                        {Number(p.usedWrites || 0).toLocaleString()} / {Number(p.dailyWriteLimit || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full ${p.blocked ? 'bg-rose-500' : p.protected ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${Math.min(100, Number(p.percentageUsed || 0))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LOCAL DB LARGEST COLLECTIONS */}
          {localDb?.topCollections?.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-black text-slate-800 dark:text-slate-200">
                  <Database className="w-3.5 h-3.5 text-sky-500" />
                  <span>أكبر الجداول حجماً محلياً</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  الإجمالي: {localDb.totalKB} KB
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {localDb.topCollections.map((c: any) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 text-[10px]"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                      {COL_LABELS_AR[c.name] || c.name}
                    </span>
                    <span className="font-mono text-slate-500 shrink-0">{c.kb}KB</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HOSTING (VERCEL & NETLIFY) + AI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-1">
                  <Server className="w-3.5 h-3.5 text-indigo-500" />
                  Vercel
                </span>
                <span className={`text-[10px] font-bold ${vercelConnected ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {vercelConnected ? 'مربوط مباشر' : 'تقديري'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 leading-relaxed">
                {vercelConnected
                  ? `الاستدعاءات: ${vercelMetrics.invocationsUsed || 0} / ${vercelMetrics.invocationsLimit || 100000} • الباندويث: ${vercelMetrics.bandwidthUsedGB || 0}GB`
                  : 'أضف VERCEL_TOKEN و VERCEL_PROJECT_ID في إعدادات السيرفر لقراءة استهلاك فيرسيل الحقيقي لحظياً.'}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-black text-amber-900 dark:text-amber-200">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  تنبيه Netlify
                </span>
                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">منفصل</span>
              </div>
              <div className="text-[10px] text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                {quotaData?.netlifyNote ||
                  'رصيد Netlify (300 نقطة) خاص بالبناء والاستضافة فقط ومستقل عن كوتا Firestore، لكنه يقرأ من نفس قاعدة البيانات.'}
              </div>
            </div>
          </div>

          {/* STUDENT LINK */}
          <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                رابط دخول الطلاب المباشر
              </span>
              <span className="text-[9px] font-bold bg-emerald-200/70 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                جاهز
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800">
              <span className="flex-1 font-mono text-[10px] text-slate-600 dark:text-slate-300 truncate text-left px-1" dir="ltr">
                {cloudRunUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedLink ? 'نُسخ' : 'نسخ'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-2.5 py-1 rounded-md bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
                title="مشاركة عبر واتساب"
              >
                <Share2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
