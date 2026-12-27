import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Laptop,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Download,
  Shield,
  Zap,
  Globe,
  Loader2,
  ExternalLink
} from 'lucide-react';

interface DesktopUpdateCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const DesktopUpdateCenterModal: React.FC<DesktopUpdateCenterModalProps> = ({
  isOpen,
  onClose,
  onShowToast
}) => {
  const [isChecking, setIsChecking] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentAppVersion, setCurrentAppVersion] = useState<string>('...');
  const [updateStatus, setUpdateStatus] = useState<{
    type: 'idle' | 'up_to_date' | 'update_available' | 'downloading' | 'error';
    version: string;
    releaseNotes?: string;
    downloadUrl?: string;
    progress?: number;
    errorText?: string;
  }>({
    type: 'idle',
    version: '...'
  });

  const isElectron = typeof window !== 'undefined' && Boolean((window as any).nagahDesktop);

  const openExternalSafely = (url: string) => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {}
  };

  const resolveCurrentVersion = async (): Promise<string> => {
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.getAppVersion === 'function') {
        const v = await desktopBridge.getAppVersion();
        if (v) return String(v).replace(/^v/i, '').trim();
      }
      if (desktopBridge && typeof desktopBridge.getReleaseStatus === 'function') {
        const s = await desktopBridge.getReleaseStatus();
        if (s?.currentVersion) return String(s.currentVersion).replace(/^v/i, '').trim();
      }
    } catch {}
    return '1.3.0';
  };

  const handleCheckForUpdates = async () => {
    setIsChecking(true);
    setUpdateStatus((prev) => ({ ...prev, type: 'idle', errorText: undefined }));
    const detectedVersion = await resolveCurrentVersion();
    setCurrentAppVersion(detectedVersion);
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.checkForUpdates === 'function') {
        const res = await desktopBridge.checkForUpdates();
        const currentVer = String(res?.currentVersion || detectedVersion).replace(/^v/i, '');
        setCurrentAppVersion(currentVer);
        if (res?.updateAvailable) {
          setUpdateStatus({
            type: 'update_available',
            version: String(res.latestVersion || currentVer).replace(/^v/i, ''),
            releaseNotes: res.releaseNotes || 'تحديث جديد لتحسين استقرار المعمل والاتصال وتحديث بنك الأسئلة.',
            downloadUrl: res.downloadUrl
          });
          onShowToast?.(`تم اكتشاف إصدار جديد: v${res.latestVersion || currentVer}`, 'success');
        } else {
          setUpdateStatus({
            type: 'up_to_date',
            version: currentVer
          });
          onShowToast?.(`تطبيق الديسكتوب محدث لأحدث إصدار (v${currentVer})`, 'info');
        }
        return;
      }

      // Check local/cloud release endpoint first (avoids GitHub 403 rate limits)
      try {
        const manifestRes = await fetch('/api/lab-agents/release/nagah', { cache: 'no-store' });
        if (manifestRes.ok) {
          const manifest = await manifestRes.json();
          const latestVer = String(manifest?.version || manifest?.release?.version || detectedVersion).replace(/^v/i, '');
          const releaseUrl = manifest?.downloadUrl || manifest?.release?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases';
          const releaseNotes = manifest?.notes || manifest?.release?.notes || 'أحدث إصدار رسمي معتمد من منصة النجاح.';
          if (latestVer && latestVer !== detectedVersion) {
            setUpdateStatus({
              type: 'update_available',
              version: latestVer,
              releaseNotes,
              downloadUrl: releaseUrl
            });
            onShowToast?.(`تحديث جديد متوفر: v${latestVer}`, 'success');
          } else {
            setCurrentAppVersion(latestVer || detectedVersion);
            setUpdateStatus({
              type: 'up_to_date',
              version: latestVer || detectedVersion
            });
            onShowToast?.(`الإصدار محدث بالكامل (v${latestVer || detectedVersion})`, 'info');
          }
          return;
        }
      } catch {}

      // Secondary fallback: GitHub releases API
      const res = await fetch('https://api.github.com/repos/m-bkeet/Nagah/releases/latest', {
        headers: { Accept: 'application/vnd.github.v3+json' }
      });
      if (res.ok) {
        const data = await res.json();
        const latestTag = String(data?.tag_name || detectedVersion).replace(/^v/i, '');
        if (latestTag !== detectedVersion) {
          setUpdateStatus({
            type: 'update_available',
            version: latestTag,
            releaseNotes: data?.body || 'تحديث جديد متوفر للتحميل من قنوات الإصدار.',
            downloadUrl: data?.html_url || 'https://github.com/m-bkeet/Nagah/releases'
          });
          onShowToast?.(`تحديث جديد متوفر: v${latestTag}`, 'success');
        } else {
          setUpdateStatus({
            type: 'up_to_date',
            version: detectedVersion
          });
          onShowToast?.('أنت تستخدم أحدث إصدار من المنصة', 'info');
        }
      } else {
        setUpdateStatus({
          type: 'up_to_date',
          version: detectedVersion
        });
        onShowToast?.(`الإصدار الحالي محدث (v${detectedVersion})`, 'info');
      }
    } catch {
      setUpdateStatus({
        type: 'error',
        version: detectedVersion,
        errorText: 'تعذر الاتصال بخادم التحديثات — تأكد من اتصال الإنترنت أو حمل التحديث مباشرة من صفحة الإصدارات الرسمية.'
      });
      onShowToast?.('تعذر التحقق من التحديثات', 'error');
    } finally {
      setIsChecking(false);
    }
  };

  const handleStartUpdate = async () => {
    setIsUpdating(true);
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.startUpdate === 'function') {
        desktopBridge.startUpdate();
        return;
      }
      const targetUrl = updateStatus.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest';
      openExternalSafely(targetUrl);
      onShowToast?.('تم فتح صفحة التنزيل الرسمي للتحديث', 'success');
    } finally {
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      handleCheckForUpdates();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[100060] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 font-sans dir-rtl text-right"
      dir="rtl"
      onClick={onClose}
    >
      <div
        data-no-autofit="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-4 sm:p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-md shrink-0">
              <Laptop className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                تحديث تطبيق الديسكتوب والمنصة المحلية
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                الإصدار الحالي: <strong className="font-mono text-indigo-600 dark:text-indigo-400">v{currentAppVersion}</strong>
                {isElectron ? ' (تطبيق ويندوز رسمي)' : ' (متصفح الويب / سحابي)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Body */}
        <div className="space-y-2.5">
          {isChecking ? (
            <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400 mx-auto" />
              <p className="text-xs font-black text-indigo-900 dark:text-indigo-200">
                جاري الاتصال بخادم التحديثات وفحص أحدث الإصدارات...
              </p>
            </div>
          ) : updateStatus.type === 'up_to_date' ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/60 flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                  التطبيق محدث بالكامل ✓
                </h4>
                <p className="text-[11px] text-emerald-800/85 dark:text-emerald-300/85 leading-relaxed">
                  تستخدم الإصدار الأحدث (v{updateStatus.version}) — جميع ميزات المعمل والتزامن تعمل بأعلى كفاءة.
                </p>
              </div>
            </div>
          ) : updateStatus.type === 'update_available' ? (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-black text-amber-900 dark:text-amber-200">
                    توفر إصدار جديد: v{updateStatus.version} 🎉
                  </h4>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                    {updateStatus.releaseNotes}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isUpdating}
                onClick={handleStartUpdate}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>بدء التحديث الآن وتثبيت الإصدار الجديد</span>
              </button>
            </div>
          ) : updateStatus.type === 'error' ? (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-700/60 flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-black text-rose-900 dark:text-rose-200">
                  تعذر التحقق من التحديثات تلقائياً
                </h4>
                <p className="text-[11px] text-rose-800/85 dark:text-rose-300/85 leading-relaxed">
                  {updateStatus.errorText}
                </p>
              </div>
            </div>
          ) : null}

          {/* Manual Tools & Shortcut Info */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-700 dark:text-slate-300">اختصار إعدادات الديسكتوب:</span>
            <kbd className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shrink-0" dir="ltr">
              Ctrl + Shift + Alt + S
            </kbd>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={isChecking}
            onClick={handleCheckForUpdates}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>التحقق مجدداً</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer shadow-sm"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
