import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Server,
  Copy,
  RefreshCw,
  X,
  Flame,
  Share2,
  Clock,
  Sparkles,
  Globe
} from 'lucide-react';
import { api } from '../services/api';

interface CloudQuotaMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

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
    } catch (err: any) {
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
    navigator.clipboard.writeText(cloudRunUrl);
    setCopiedLink(true);
    if (showToast) showToast('تم نسخ الرابط المباشر للطلاب', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`رابط منصة مركز النجاح المباشر:\n${cloudRunUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const readsUsed = quotaData?.firestore?.readsToday || 0;
  const readsMax = quotaData?.firestore?.limits?.dailyReads || 50000;
  const readsRemaining = Math.max(0, readsMax - readsUsed);
  const readsPct = Math.min(100, Math.round((readsUsed / Math.max(1, readsMax)) * 100));

  const writesUsed = quotaData?.firestore?.writesToday || 0;
  const writesMax = quotaData?.firestore?.limits?.dailyWrites || 40000;
  const writesRemaining = Math.max(0, writesMax - writesUsed);
  const writesPct = Math.min(100, Math.round((writesUsed / Math.max(1, writesMax)) * 100));

  const isFirestorePaused = Boolean(quotaData?.firestore?.circuitBreaker?.active);
  const resetAtCairo = quotaData?.firestore?.resetAtCairo || '10:00 ص بتوقيت القاهرة';
  const resetHours = quotaData?.firestore?.resetCountdownHours ?? 0;
  const resetMins = quotaData?.firestore?.resetCountdownMinutes ?? 0;

  const vercelMetrics = quotaData?.vercel?.metrics || quotaData?.vercelTelemetry || {};
  const deploymentStatus = quotaData?.vercel?.deploymentStatus || 'READY';
  const bwUsed = vercelMetrics.bandwidthUsedGB ?? 0;
  const bwMax = vercelMetrics.bandwidthLimitGB ?? 100;
  const bwPct = Math.min(100, Math.round((bwUsed / Math.max(1, bwMax)) * 100));

  const invUsed = vercelMetrics.invocationsUsed ?? 0;
  const invMax = vercelMetrics.invocationsLimit ?? 100000;
  const invPct = Math.min(100, Math.round((invUsed / Math.max(1, invMax)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl dir-rtl text-xs flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isFirestorePaused
                ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/50'
                : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50'
            }`}>
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
                مركز مراقبة الكوتا والأنظمة السحابية
              </h3>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                يتجدد يومياً {resetAtCairo} ({resetHours}س {resetMins}د متبقية)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              isFirestorePaused
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}>
              {isFirestorePaused ? 'وصل للحد اليومي على Google' : 'نشطة ✓'}
            </span>
            <button
              type="button"
              onClick={() => fetchQuotaStatus(true)}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
              title="تحديث"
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
        <div className="p-4 space-y-3">
          {/* FIRESTORE METRICS */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Flame className={`w-4 h-4 ${isFirestorePaused ? 'text-rose-500' : 'text-amber-500'}`} />
                استهلاك قاعدة البيانات (Firestore)
              </span>
              <span className={`font-mono text-[10px] ${isFirestorePaused ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-slate-500'}`}>
                {isFirestorePaused ? '0 متبقي اليوم' : `محلياً: متبقي ~${readsRemaining.toLocaleString()}`}
              </span>
            </div>

            {isFirestorePaused && (
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-[10px] text-rose-800 dark:text-rose-200 leading-relaxed font-bold">
                وصل المشروع كله (الرابط المشترك + التطوير + فيرسل) إلى الحد اليومي المجاني على Google (50,000 وحدة قراءة)، لذا تم إيقاف المزامنة مؤقتاً حتى الساعة {resetAtCairo} مع استمرار عمل بياناتك محلياً بالكامل.
              </div>
            )}

            {/* Reads bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-400">
                  {isFirestorePaused ? 'القراءات المسجّلة بهذه النسخة فقط (منذ التشغيل)' : 'وحدات القراءة (هذه النسخة • 4KB/وحدة)'}
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {isFirestorePaused ? `50,000 / 50,000 (محلي: ${readsUsed.toLocaleString()})` : `${readsUsed.toLocaleString()} / ${readsMax.toLocaleString()}`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className={`h-full ${isFirestorePaused || readsPct > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${isFirestorePaused ? 100 : readsPct}%` }} />
              </div>
            </div>

            {/* Writes bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-400">وحدات الكتابة (هذه النسخة منذ التشغيل)</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {writesUsed.toLocaleString()} / {writesMax.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className={`h-full ${writesPct > 85 ? 'bg-rose-500' : 'bg-amber-500'}`} style={{ width: `${writesPct}%` }} />
              </div>
            </div>

            <div className="text-[9.5px] text-slate-500 dark:text-slate-400 leading-snug pt-0.5">
              ملاحظة: الرقم أعلاه يُحسب من داخل هذه النسخة فقط ويُصفّر مع إعادة التشغيل. الرقم الرسمي المجمّع لجميع الروابط يظهر في لوحة Firebase Console.
            </div>
          </div>

          {/* VERCEL & CLOUD RUN STATUS */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-1">
                  <Server className="w-3.5 h-3.5 text-indigo-500" />
                  خادم الاستضافة
                </span>
                <span className="text-[10px] font-bold text-emerald-600">نشط ✓</span>
              </div>
              <div className="text-[10px] text-slate-500">
                النطاق يعمل بكفاءة تامة بدون انقطاع.
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                  ذكاء Gemini
                </span>
                <span className="text-[10px] font-bold text-violet-600 font-mono">جاهز</span>
              </div>
              <div className="text-[10px] text-slate-500">
                توليد الاختبارات التفاعلية والترجمة الفورية.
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
                جاهز للمشاركة
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800">
              <span className="flex-1 font-mono text-[10px] text-slate-600 dark:text-slate-300 truncate text-left dir-ltr select-all px-1">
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

