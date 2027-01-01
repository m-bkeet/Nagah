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
  Loader2,
  Clock,
  Sparkles
} from 'lucide-react';

export interface DesktopUpdateInfo {
  version: string;
  releasedAt?: string | null;
  builtAt?: string | null;
  commitSha?: string | null;
  changelog?: string[];
  releaseNotes?: string;
  downloadUrl?: string;
  updateKind?: 'hot' | 'shell';
  sizeMB?: number | null;
}

interface DesktopUpdateCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
  initialUpdateInfo?: DesktopUpdateInfo | null;
}

const APP_FALLBACK_VERSION = '1.4.1';

function compareSemver(a: string, b: string): number {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function parseChangelog(raw?: string[] | string): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\s\-*•]+/, '').trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

function formatReleaseDateTime(iso?: string | null): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString('ar-EG', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return null;
  }
}

export const DesktopUpdateCenterModal: React.FC<DesktopUpdateCenterModalProps> = ({
  isOpen,
  onClose,
  onShowToast,
  initialUpdateInfo
}) => {
  const [isChecking, setIsChecking] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentAppVersion, setCurrentAppVersion] = useState<string>(APP_FALLBACK_VERSION);
  const [updateStatus, setUpdateStatus] = useState<{
    type: 'idle' | 'up_to_date' | 'update_available' | 'downloading' | 'installed' | 'error';
    version: string;
    releasedAt?: string | null;
    builtAt?: string | null;
    commitSha?: string | null;
    changelog?: string[];
    releaseNotes?: string;
    downloadUrl?: string;
    progress?: number;
    statusText?: string;
    errorText?: string;
    updateKind?: 'hot' | 'shell';
    sizeMB?: number | null;
  }>({
    type: initialUpdateInfo?.version ? 'update_available' : 'idle',
    version: initialUpdateInfo?.version || APP_FALLBACK_VERSION,
    releasedAt: initialUpdateInfo?.releasedAt || null,
    builtAt: initialUpdateInfo?.builtAt || initialUpdateInfo?.releasedAt || null,
    commitSha: initialUpdateInfo?.commitSha || null,
    changelog: initialUpdateInfo?.changelog || parseChangelog(initialUpdateInfo?.releaseNotes),
    releaseNotes: initialUpdateInfo?.releaseNotes,
    downloadUrl: initialUpdateInfo?.downloadUrl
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
    return APP_FALLBACK_VERSION;
  };

  const handleCheckForUpdates = async () => {
    setIsChecking(true);
    setUpdateStatus((prev) => ({
      ...prev,
      type: prev.type === 'downloading' ? 'downloading' : 'idle',
      errorText: undefined
    }));
    const detectedVersion = await resolveCurrentVersion();
    setCurrentAppVersion(detectedVersion);
    try {
      // Always fetch lightweight /version.json for exact web/cloud push timestamp + commit short SHA
      let webManifest: any = null;
      try {
        const vRes = await fetch(`/version.json?ts=${Date.now()}`, { cache: 'no-store' });
        if (vRes.ok) {
          webManifest = await vRes.json().catch(() => null);
        }
      } catch {}

      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.checkForUpdates === 'function') {
        const res = await desktopBridge.checkForUpdates();
        const currentVer = String(res?.currentVersion || detectedVersion).replace(/^v/i, '');
        setCurrentAppVersion(currentVer);
        const latestVer = String(res?.latestVersion || currentVer).replace(/^v/i, '');
        const changelog = parseChangelog(res?.changelog || res?.releaseNotes);
        const builtAt = res?.builtAt || webManifest?.builtAt || webManifest?.releasedAt || res?.releasedAt || null;
        const commitSha = webManifest?.commitSha || null;
        if (res?.updateAvailable && (res?.updateKind === 'hot' || compareSemver(latestVer, currentVer) > 0)) {
          const isHot = res?.updateKind === 'hot';
          const sizeMB = typeof res?.sizeMB === 'number' ? res.sizeMB : null;
          setUpdateStatus({
            type: 'update_available',
            version: latestVer,
            releasedAt: res.releasedAt || builtAt,
            builtAt,
            commitSha: res?.commitSha || commitSha,
            updateKind: isHot ? 'hot' : 'shell',
            sizeMB,
            changelog: changelog.length > 0 ? changelog : [isHot ? 'تحديث سريع للواجهة والخدمات بدون إعادة تثبيت.' : 'تحسينات في الأداء والاستقرار وحفظ البيانات المحلية بأمان.'],
            releaseNotes: res.releaseNotes,
            downloadUrl: res.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
          });
          onShowToast?.(
            isHot
              ? `تحديث سريع متاح${sizeMB ? ` (${sizeMB} MB)` : ''} بدون إعادة تثبيت: v${latestVer}`
              : `تحديث جذري جديد للتطبيق (.exe): v${latestVer}`,
            'success'
          );
        } else {
          setUpdateStatus({
            type: 'up_to_date',
            version: currentVer,
            releasedAt: res?.releasedAt || builtAt,
            builtAt,
            commitSha,
            changelog: changelog.length > 0 ? changelog : parseChangelog(webManifest?.changelog)
          });
        }
        return;
      }

      // 1) Primary lightweight static manifest (/version.json)
      if (webManifest) {
        const latestVer = String(webManifest?.version || detectedVersion).replace(/^v/i, '').trim();
        const changelog = parseChangelog(webManifest?.changelog || webManifest?.notes);
        const releaseUrl = webManifest?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest';
        const builtAt = webManifest?.builtAt || webManifest?.releasedAt || null;
        const commitSha = webManifest?.commitSha || null;
        if (latestVer && compareSemver(latestVer, detectedVersion) > 0) {
          setUpdateStatus({
            type: 'update_available',
            version: latestVer,
            releasedAt: webManifest?.releasedAt || builtAt,
            builtAt,
            commitSha,
            changelog,
            downloadUrl: releaseUrl
          });
          onShowToast?.(`تحديث جديد متاح: v${latestVer}`, 'success');
        } else {
          setUpdateStatus({
            type: 'up_to_date',
            version: detectedVersion,
            releasedAt: webManifest?.releasedAt || builtAt,
            builtAt,
            commitSha,
            changelog
          });
        }
        return;
      }

      // 2) Secondary fallback: GitHub Releases API
      const res = await fetch('https://api.github.com/repos/m-bkeet/Nagah/releases/latest', {
        headers: { Accept: 'application/vnd.github.v3+json' }
      });
      if (res.ok) {
        const data = await res.json();
        const latestTag = String(data?.tag_name || detectedVersion).replace(/^v/i, '').trim();
        const changelog = parseChangelog(data?.body);
        if (latestTag && compareSemver(latestTag, detectedVersion) > 0) {
          setUpdateStatus({
            type: 'update_available',
            version: latestTag,
            releasedAt: data?.published_at || data?.created_at || null,
            changelog: changelog.length > 0 ? changelog : ['تحديث جديد متوفر للتحميل من إصدارات GitHub الرسمية.'],
            downloadUrl: data?.html_url || 'https://github.com/m-bkeet/Nagah/releases/latest'
          });
          onShowToast?.(`تحديث جديد متاح: v${latestTag}`, 'success');
        } else {
          setUpdateStatus({
            type: 'up_to_date',
            version: detectedVersion,
            releasedAt: data?.published_at || null,
            changelog
          });
        }
      } else {
        setUpdateStatus({
          type: 'up_to_date',
          version: detectedVersion
        });
      }
    } catch {
      setUpdateStatus({
        type: 'error',
        version: detectedVersion,
        errorText: 'تعذر الاتصال بخادم التحديثات — تأكد من اتصال الإنترنت أو افتح صفحة الإصدارات الرسمية.'
      });
      onShowToast?.('تعذر التحقق من التحديثات', 'error');
    } finally {
      setIsChecking(false);
    }
  };

  const handleStartUpdate = async () => {
    setIsUpdating(true);
    const targetUrl = updateStatus.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest';
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.startUpdate === 'function') {
        setUpdateStatus((prev) => ({
          ...prev,
          type: 'downloading',
          progress: 5,
          statusText: 'جارٍ تنزيل التحديث وتجهيزه للتثبيت وإعادة التشغيل...'
        }));
        const res = await desktopBridge.startUpdate(targetUrl);
        if (res?.mode === 'external_download') {
          setIsUpdating(false);
          onShowToast?.('تم فتح رابط تنزيل الإصدار الجديد من GitHub Releases', 'success');
        }
        return;
      }
      openExternalSafely(targetUrl);
      onShowToast?.('تم فتح صفحة التنزيل الرسمي للتحديث', 'success');
      setIsUpdating(false);
    } catch {
      setIsUpdating(false);
      onShowToast?.('تعذر بدء التحديث التلقائي — يمكنك التحميل من صفحة الإصدارات', 'error');
    }
  };

  // Subscribe to live download/install progress from desktop main process
  useEffect(() => {
    if (!isOpen) return;
    const desktopBridge = (window as any).nagahDesktop;
    if (!desktopBridge || typeof desktopBridge.onUpdateProgress !== 'function') return;
    const unsubscribe = desktopBridge.onUpdateProgress((payload: any) => {
      if (!payload) return;
      if (payload.updatePhase === 'downloading') {
        setIsUpdating(true);
        setUpdateStatus((prev) => ({
          ...prev,
          type: 'downloading',
          progress: Number(payload.downloadProgressPct) || 0,
          statusText: payload.tooltipText || 'جارٍ تنزيل التحديث...'
        }));
      } else if (payload.updatePhase === 'ready_to_install' || payload.updatePhase === 'installed') {
        setIsUpdating(false);
        setUpdateStatus((prev) => ({
          ...prev,
          type: 'installed',
          progress: 100,
          statusText: payload.tooltipText || 'اكتمل التنزيل — جاهز لإعادة التشغيل والتثبيت الآن'
        }));
      } else if (payload.updatePhase === 'failed') {
        setIsUpdating(false);
        setUpdateStatus((prev) => ({
          ...prev,
          type: 'error',
          errorText: payload.tooltipText || 'تعذر إكمال التحديث التلقائي.'
        }));
      }
    });
    return () => {
      try {
        unsubscribe?.();
      } catch {}
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialUpdateInfo?.version) {
      resolveCurrentVersion().then((v) => setCurrentAppVersion(v));
      setUpdateStatus({
        type: 'update_available',
        version: String(initialUpdateInfo.version).replace(/^v/i, ''),
        releasedAt: initialUpdateInfo.releasedAt || null,
        changelog: parseChangelog(initialUpdateInfo.changelog || initialUpdateInfo.releaseNotes),
        releaseNotes: initialUpdateInfo.releaseNotes,
        downloadUrl: initialUpdateInfo.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
      });
    } else {
      handleCheckForUpdates();
    }
  }, [isOpen, initialUpdateInfo]);

  if (!isOpen) return null;

  const formattedReleaseTime = formatReleaseDateTime(updateStatus.releasedAt);
  const changelogItems = updateStatus.changelog && updateStatus.changelog.length > 0
    ? updateStatus.changelog
    : parseChangelog(updateStatus.releaseNotes);

  const modalContent = (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[100060] bg-white/60 dark:bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 font-sans dir-rtl text-right"
      dir="rtl"
      onClick={() => { if (!isUpdating) onClose(); }}
    >
      <div
        data-no-autofit="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 sm:p-5 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-md shrink-0">
              <Laptop className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                مركز تحديث تطبيق سطح المكتب
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                الإصدار الحالي: <strong className="font-mono text-indigo-600 dark:text-indigo-400">v{currentAppVersion}</strong>
                {isElectron ? ' • تطبيق ويندوز (.exe)' : ' • وضع السحابة / المتصفح'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isUpdating}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Body */}
        <div className="space-y-3">
          {isChecking ? (
            <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400 mx-auto" />
              <p className="text-xs font-black text-indigo-900 dark:text-indigo-200">
                جارٍ فحص التحديثات الجديدة عبر version.json وGitHub Releases...
              </p>
            </div>
          ) : updateStatus.type === 'downloading' || updateStatus.type === 'installed' ? (
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-700/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-indigo-900 dark:text-indigo-200">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                  <span>{updateStatus.statusText || 'جارٍ تنزيل الإصدار الجديد...'}</span>
                </div>
                <span className="font-mono text-xs font-black text-indigo-700 dark:text-indigo-300">
                  {Math.round(updateStatus.progress || 0)}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-indigo-200/70 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-emerald-500 to-indigo-600 transition-all duration-300 rounded-full"
                  style={{ width: `${Math.max(4, Math.min(100, updateStatus.progress || 0))}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                سيتم التثبيت وإعادة التشغيل تلقائياً فور اكتمال التحميل دون المساس بمجلد البيانات أو النسخ الاحتياطية.
              </p>
            </div>
          ) : updateStatus.type === 'up_to_date' ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/60 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <h4 className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                    التطبيق محدّث لأحدث إصدار (v{updateStatus.version})
                  </h4>
                  {(formatReleaseDateTime(updateStatus.builtAt || updateStatus.releasedAt)) && (
                    <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 flex-wrap">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>تاريخ ووقت آخر رفع للمنصة: {formatReleaseDateTime(updateStatus.builtAt || updateStatus.releasedAt)}</span>
                      {updateStatus.commitSha && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-200/70 dark:bg-emerald-900/60 font-mono text-[10px]" dir="ltr">
                          #{updateStatus.commitSha}
                        </span>
                      )}
                    </p>
                  )}
                  <p className="text-[10.5px] text-emerald-800/80 dark:text-emerald-300/80 leading-relaxed">
                    التحديثات تراكمية مباشرة: عند صدور أكثر من تحديث متتالي، يقفز التطبيق تلقائياً لأحدث إصدار في خطوة واحدة.
                  </p>
                </div>
              </div>
              {changelogItems.length > 0 && (
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/60 border border-emerald-200/70 dark:border-emerald-800/50 p-2.5 space-y-1">
                  <div className="text-[10.5px] font-black text-slate-700 dark:text-slate-200">أحدث ما تم رفعه في هذا الإصدار:</div>
                  <ul className="space-y-0.5 pr-1 max-h-28 overflow-y-auto">
                    {changelogItems.map((item, idx) => (
                      <li key={idx} className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-1.5">
                        <span className="text-emerald-600 dark:text-emerald-400 font-black">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : updateStatus.type === 'update_available' ? (
            <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 space-y-3">
              {/* Version & Release Timestamp */}
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-amber-950 dark:text-amber-100">
                      تحديث تراكمي متاح: <span className="font-mono text-indigo-700 dark:text-amber-300">v{updateStatus.version}</span>
                    </h4>
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-800 dark:text-amber-300/90 mt-0.5 flex-wrap">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        تاريخ ووقت آخر رفع: {formattedReleaseTime || formatReleaseDateTime(updateStatus.builtAt) || 'إصدار حديث'}
                      </span>
                      {updateStatus.commitSha && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/60 font-mono text-[10px]" dir="ltr">
                          #{updateStatus.commitSha}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/70 border border-amber-300/80 dark:border-amber-700 text-[10px] font-mono font-bold text-slate-700 dark:text-amber-200">
                  v{currentAppVersion} ← v{updateStatus.version}
                </span>
              </div>

              <div className="px-2.5 py-1.5 rounded-lg bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 text-[10.5px] font-bold text-indigo-900 dark:text-indigo-200">
                {updateStatus.updateKind === 'hot'
                  ? `تحديث سريع خفيف (${updateStatus.sizeMB ? `${updateStatus.sizeMB} MB` : '2–6 MB'}): يُطبّق داخلياً في ثوانٍ بدون إعادة تثبيت البرنامج.`
                  : 'تحديث جذري للتطبيق (.exe): يُوصى بتثبيته للحصول على أحدث محرك تشغيل وتحديثات الأمان.'}
              </div>

              {/* Changelog List */}
              {changelogItems.length > 0 && (
                <div className="rounded-xl bg-white/85 dark:bg-slate-900/75 border border-amber-200/80 dark:border-amber-800/50 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-800 dark:text-slate-100">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>قائمة التعديلات الجديدة في هذا الإصدار:</span>
                  </div>
                  <ul className="space-y-1 pr-1 max-h-40 overflow-y-auto">
                    {changelogItems.map((item, idx) => (
                      <li key={idx} className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-1.5">
                        <span className="text-emerald-600 dark:text-emerald-400 font-black mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Data Safety Guarantee */}
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 text-[11px] text-emerald-900 dark:text-emerald-200 font-bold">
                <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  تحديث آمن 100%: لا يمس مجلد البيانات (<code className="font-mono">data/</code>) ولا النسخ الاحتياطية (<code className="font-mono">backups/</code>) ولا ملف الإعدادات (<code className="font-mono">.env</code>).
                </span>
              </div>

              <button
                type="button"
                disabled={isUpdating}
                onClick={handleStartUpdate}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>موافق — تحميل وتثبيت وإعادة التشغيل الآن</span>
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

          {/* Shortcut Info */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-700 dark:text-slate-300">اختصار إعدادات سطح المكتب:</span>
            <kbd className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shrink-0" dir="ltr">
              Ctrl + Shift + Alt + S
            </kbd>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={isChecking || isUpdating}
            onClick={handleCheckForUpdates}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>التحقق مجدداً</span>
          </button>

          <button
            type="button"
            disabled={isUpdating}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black cursor-pointer shadow-sm"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
