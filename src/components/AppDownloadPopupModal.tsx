import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Download,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  Laptop,
  Calendar,
  HardDrive,
  FileCheck2
} from 'lucide-react';

export type OfficialDesktopAppKey = 'nagah' | 'nagah_lab' | 'nagah_tr';

export interface DesktopReleaseManifestItem {
  appRole: OfficialDesktopAppKey | string;
  product: string;
  productAr: string;
  displayNameAr: string;
  shortcutName?: string;
  subtitleAr?: string;
  channel: 'stable' | 'testing';
  version: string;
  minCompatibleVersion?: string;
  packageType: string;
  fileName: string;
  downloadUrl: string;
  releasePageUrl: string;
  latestReleaseTag?: string | null;
  downloadAvailable?: boolean;
  hasPublishedAsset?: boolean;
  githubSynced?: boolean;
  sha256: string;
  sizeBytes: number;
  signatureAlgorithm: string;
  signatureStatus: string;
  releasedAt: string | null;
  notesAr?: string[];
  components?: string[];
}

interface AppDownloadPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  appKey: OfficialDesktopAppKey;
  titleOverride?: string;
  extraFooter?: React.ReactNode;
}

const APP_FRIENDLY_NAME: Record<OfficialDesktopAppKey, string> = {
  nagah: 'نجاح',
  nagah_lab: 'نجاح لاب',
  nagah_tr: 'نجاح TR'
};

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'سيظهر عند نشر الإصدار على GitHub';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatReleaseDate(iso?: string | null): string {
  if (!iso) return 'بانتظار نشر أول إصدار من GitHub Actions';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

export const AppDownloadPopupModal: React.FC<AppDownloadPopupModalProps> = ({
  isOpen,
  onClose,
  appKey,
  titleOverride,
  extraFooter
}) => {
  const [manifest, setManifest] = useState<DesktopReleaseManifestItem | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string>('');
  const [githubSynced, setGithubSynced] = useState<boolean>(false);

  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadPct, setDownloadPct] = useState<number>(0);
  const [downloadedBytes, setDownloadedBytes] = useState<number>(0);
  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [downloadError, setDownloadError] = useState<string>('');
  const [downloadSuccessMsg, setDownloadSuccessMsg] = useState<string>('');
  const [copiedSha, setCopiedSha] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);

  const fetchManifest = async (forceRefresh = false) => {
    setLoading(true);
    setFetchError('');
    try {
      const url = `/api/lab-agents/manifest?app=${encodeURIComponent(appKey)}${forceRefresh ? '&refresh=1' : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data?.manifest) {
        setManifest(data.manifest);
        setGithubSynced(Boolean(data.githubSynced));
      } else {
        setFetchError(data?.error || 'تعذر قراءة بيانات الإصدار من الخادم.');
      }
    } catch {
      setFetchError('تعذر الاتصال بالخادم للتحقق من أحدث إصدار.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      if (abortRef.current) {
        try { abortRef.current.abort(); } catch {}
        abortRef.current = null;
      }
      setIsDownloading(false);
      setDownloadPct(0);
      setDownloadError('');
      setDownloadSuccessMsg('');
      return;
    }
    fetchManifest(false);
  }, [isOpen, appKey]);

  if (!isOpen) return null;

  const friendlyName = titleOverride || manifest?.displayNameAr || manifest?.productAr || APP_FRIENDLY_NAME[appKey];
  const hasRealHash = Boolean(manifest?.sha256 && /^[a-f0-9]{64}$/i.test(manifest.sha256.trim()));
  const canDirectDownload = Boolean(manifest?.downloadUrl) && (manifest?.hasPublishedAsset !== false || manifest?.downloadAvailable === true);

  const proxyDownloadUrl = `/api/lab-agents/download?app=${encodeURIComponent(appKey)}`;

  const triggerSameOriginDownload = (url: string, fileName: string) => {
    // Avoid target="_blank" so iframe/Electron popup blockers never kill the download
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      try { document.body.removeChild(a); } catch {}
    }, 500);
  };

  const handleElectronDownload = async (saveAs: boolean): Promise<boolean> => {
    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    if (!desktopBridge || typeof desktopBridge.downloadFile !== 'function' || !manifest) {
      return false;
    }
    setIsDownloading(true);
    setDownloadPct(0);
    setDownloadedBytes(0);
    setTotalBytes(manifest.sizeBytes || 0);
    setDownloadError('');
    setDownloadSuccessMsg('');

    let unsub: (() => void) | null = null;
    if (typeof desktopBridge.onDownloadProgress === 'function') {
      unsub = desktopBridge.onDownloadProgress((p: any) => {
        if (typeof p?.pct === 'number') setDownloadPct(p.pct);
        if (typeof p?.received === 'number') setDownloadedBytes(p.received);
        if (typeof p?.total === 'number' && p.total > 0) setTotalBytes(p.total);
      });
    }
    try {
      const res = await desktopBridge.downloadFile({
        url: manifest.downloadUrl,
        fileName: manifest.fileName,
        saveAs
      });
      if (res?.ok) {
        setDownloadPct(100);
        setDownloadSuccessMsg(`تم حفظ ${manifest.fileName} بنجاح في: ${res.filePath || 'مجلد التنزيلات'} ✅`);
      } else if (res?.canceled) {
        setDownloadError('تم إلغاء اختيار مكان الحفظ.');
      } else {
        setDownloadError(res?.error || 'فشل تنزيل الملف — جرّب فتح صفحة الإصدارات.');
      }
    } catch {
      setDownloadError('تعذر إتمام التنزيل المباشر — جرّب فتح صفحة الإصدارات.');
    } finally {
      try { unsub?.(); } catch {}
      setIsDownloading(false);
    }
    return true;
  };

  const handleDirectSave = async () => {
    if (!manifest || isDownloading) return;
    if (!canDirectDownload) {
      setDownloadError('لم يتم نشر ملف التثبيت (.exe) بعد في GitHub Releases — يمكنك فتح صفحة الإصدارات للتحقق.');
      return;
    }
    if (await handleElectronDownload(false)) return;

    setDownloadError('');
    setDownloadPct(100);
    triggerSameOriginDownload(proxyDownloadUrl, manifest.fileName);
    setDownloadSuccessMsg(`تم بدء تنزيل وحفظ ${manifest.fileName} في مجلد التنزيلات بجهازك ✅`);
  };

  const handleStartDownload = async () => {
    if (!manifest || isDownloading) return;
    if (!canDirectDownload) {
      setDownloadError('لم يتم نشر ملف التثبيت (.exe) بعد في GitHub Releases — يمكنك فتح صفحة الإصدارات للتحقق.');
      return;
    }

    // Native Windows Save As dialog when running inside Nagah Desktop App
    if (await handleElectronDownload(true)) return;

    setIsDownloading(true);
    setDownloadPct(0);
    setDownloadedBytes(0);
    setTotalBytes(manifest.sizeBytes || 0);
    setDownloadError('');
    setDownloadSuccessMsg('');

    const controller = new AbortController();
    abortRef.current = controller;

    const isVercelHost =
      typeof window !== 'undefined' && /(^|\.)vercel\.app$/i.test(window.location.hostname || '');

    // On Vercel serverless, streaming an 80MB .exe through Lambda exceeds the 4.5MB response limit;
    // trigger the verified server redirect straight to GitHub's signed download asset instead.
    if (isVercelHost) {
      triggerSameOriginDownload(proxyDownloadUrl, manifest.fileName);
      setDownloadPct(100);
      setDownloadSuccessMsg(`تم بدء تنزيل ${manifest.fileName} مباشرة عبر المتصفح — يمكنك اختيار مجلد الحفظ من إعدادات المتصفح ✅`);
      setIsDownloading(false);
      abortRef.current = null;
      return;
    }

    try {
      // Prompt Save File Picker FIRST (must happen directly inside user gesture)
      let fileHandle: any = null;
      if (typeof (window as any).showSaveFilePicker === 'function') {
        try {
          fileHandle = await (window as any).showSaveFilePicker({
            suggestedName: manifest.fileName,
            types: [
              {
                description: 'Windows Installer (.exe)',
                accept: { 'application/octet-stream': ['.exe'] }
              }
            ]
          });
        } catch (pickerErr: any) {
          if (pickerErr?.name === 'AbortError') {
            setDownloadError('تم إلغاء اختيار مكان الحفظ.');
            return;
          }
          fileHandle = null;
        }
      }

      const response = await fetch(`${proxyDownloadUrl}&mode=stream`, {
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentLength = Number(response.headers.get('content-length') || manifest.sizeBytes || 0);
      setTotalBytes(contentLength);

      if (!response.body) {
        triggerSameOriginDownload(proxyDownloadUrl, manifest.fileName);
        setDownloadPct(100);
        setDownloadSuccessMsg(`تم بدء تنزيل ${manifest.fileName} عبر المتصفح ✅`);
        return;
      }

      const reader = response.body.getReader();
      let received = 0;

      if (fileHandle) {
        const writable = await fileHandle.createWritable();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              await writable.write(value);
              received += value.byteLength;
              setDownloadedBytes(received);
              if (contentLength > 0) {
                setDownloadPct(Math.min(99, Math.round((received / contentLength) * 100)));
              }
            }
          }
          await writable.close();
          setDownloadPct(100);
          setDownloadSuccessMsg(`تم تنزيل وحفظ ${manifest.fileName} في المكان الذي اخترته بنجاح ✅`);
          return;
        } catch (writeErr) {
          try { await writable.abort(); } catch {}
          throw writeErr;
        }
      }

      const chunks: BlobPart[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          setDownloadedBytes(received);
          if (contentLength > 0) {
            setDownloadPct(Math.min(99, Math.round((received / contentLength) * 100)));
          }
        }
      }

      const blob = new Blob(chunks, { type: 'application/octet-stream' });
      const objectUrl = URL.createObjectURL(blob);
      triggerSameOriginDownload(objectUrl, manifest.fileName);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
      setDownloadPct(100);
      setDownloadSuccessMsg(`تم اكتمال تنزيل وحفظ ${manifest.fileName} بنجاح ✅`);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setDownloadError('تم إيقاف التنزيل.');
      } else {
        try {
          triggerSameOriginDownload(proxyDownloadUrl, manifest.fileName);
          setDownloadPct(100);
          setDownloadSuccessMsg(`تم تحويل تنزيل ${manifest.fileName} إلى مدير التنزيلات بالمتصفح ✅`);
        } catch {
          setDownloadError('فشل تنزيل الملف تلقائياً — جرّب فتح صفحة الإصدارات (GitHub) مباشرة.');
        }
      }
    } finally {
      setIsDownloading(false);
      abortRef.current = null;
    }
  };

  const handleCopySha = () => {
    if (!manifest?.sha256) return;
    try {
      navigator.clipboard?.writeText(manifest.sha256);
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 2000);
    } catch {}
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[290] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-l from-sky-50 via-white to-amber-50/80 dark:from-indigo-900 dark:via-slate-900 dark:to-amber-900 text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-white/10 border border-amber-300/70 dark:border-white/20 flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5 text-amber-600 dark:text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black truncate">
                تطبيق {friendlyName} للويندوز
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-200 truncate">
                {manifest?.subtitleAr || 'التنزيل الرسمي المعتمد'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fetchManifest(true)}
              disabled={loading}
              className="p-2 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/20 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-white cursor-pointer disabled:opacity-50"
              title="التحقق الآن من أحدث إصدار"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white dark:bg-white/10 hover:bg-rose-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Mandatory Confirmation Prompt */}
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200 leading-relaxed">
            يتوفر إصدار أحدث من تطبيق {friendlyName}. هل تريد تنزيله الآن؟
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
              جارٍ التحقق من أحدث إصدار متاح في GitHub Releases...
            </div>
          ) : fetchError ? (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
              <span>{fetchError}</span>
              <button
                type="button"
                onClick={() => fetchManifest(true)}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer shrink-0"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : manifest ? (
            <>
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                    <FileCheck2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>الإصدار</span>
                  </div>
                  <div className="font-black text-sm text-indigo-700 dark:text-indigo-300 mt-0.5 font-mono" dir="ltr">
                    v{manifest.version}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                    {manifest.latestReleaseTag || (githubSynced ? 'GitHub Synced' : 'محلي')}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-500" />
                    <span>حجم الملف</span>
                  </div>
                  <div className="font-black text-xs text-slate-900 dark:text-white mt-1">
                    {formatFileSize(manifest.sizeBytes)}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 truncate font-mono" dir="ltr">
                    {manifest.fileName}
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" />
                    <span>تاريخ النشر</span>
                  </div>
                  <div className="font-bold text-[11px] text-slate-800 dark:text-slate-100 mt-1">
                    {formatReleaseDate(manifest.releasedAt)}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    اختصار: {manifest.shortcutName || friendlyName}
                  </div>
                </div>
              </div>

              {/* Release Notes / Description */}
              {Array.isArray(manifest.notesAr) && manifest.notesAr.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-xs font-black text-slate-800 dark:text-slate-100">تفاصيل التطبيق والإصدار:</div>
                  <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    {manifest.notesAr.map((note, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Honest No-Asset Notice when CI release hasn't been published yet */}
              {!canDirectDownload && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-black">ملف التثبيت (.exe) غير منشور بعد على GitHub Releases</div>
                    <p className="text-[11px] leading-relaxed">
                      بمجرد تشغيل <strong>GitHub Actions (Build & Release All 3 Official Nagah Windows Apps)</strong> سيظهر ملف <code>{manifest.fileName}</code> وحجمه وبصمة SHA-256 الحقيقية هنا تلقائياً.
                    </p>
                  </div>
                </div>
              )}

              {/* SHA-256 Hash Box */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-black text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>بصمة التحقق (SHA-256):</span>
                  </span>
                  {hasRealHash && (
                    <button
                      type="button"
                      onClick={handleCopySha}
                      className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedSha ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedSha ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  )}
                </div>
                <div className="font-mono text-[10px] break-all text-slate-700 dark:text-emerald-300 select-all" dir="ltr">
                  {hasRealHash ? manifest.sha256 : 'PENDING_CI_RELEASE_SHA256 — لم يُصدر بعد'}
                </div>
              </div>

              {/* Download Progress Bar */}
              {(isDownloading || downloadPct > 0) && (
                <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-black text-indigo-900 dark:text-indigo-200">
                    <span>{isDownloading ? 'جاري تنزيل ملف التثبيت...' : 'حالة التنزيل'}</span>
                    <span className="font-mono tabular-nums">{downloadPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-indigo-200/70 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-150"
                      style={{ width: `${downloadPct}%` }}
                    />
                  </div>
                  {downloadedBytes > 0 && (
                    <div className="text-[10px] font-mono text-slate-500" dir="ltr">
                      {formatFileSize(downloadedBytes)}
                      {totalBytes > 0 ? ` / ${formatFileSize(totalBytes)}` : ''}
                    </div>
                  )}
                </div>
              )}

              {downloadError && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
                  <span>{downloadError}</span>
                  {canDirectDownload && (
                    <button
                      type="button"
                      onClick={handleStartDownload}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer shrink-0"
                    >
                      إعادة المحاولة
                    </button>
                  )}
                </div>
              )}

              {downloadSuccessMsg && (
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {downloadSuccessMsg}
                </div>
              )}

              {/* Action Buttons: Save + Save As + Cancel + Release Link */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDownloading || !canDirectDownload}
                  onClick={handleDirectSave}
                  className="flex-1 min-w-[120px] py-3 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>حفظ (Save)</span>
                </button>

                <button
                  type="button"
                  disabled={isDownloading || !canDirectDownload}
                  onClick={handleStartDownload}
                  className="flex-1 min-w-[130px] py-3 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-sm"
                >
                  <HardDrive className={`w-4 h-4 ${isDownloading ? 'animate-pulse' : ''}`} />
                  <span>{isDownloading ? `جارٍ (${downloadPct}%)` : 'حفظ باسم (Save As)'}</span>
                </button>

                <a
                  href={manifest.releasePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="فتح صفحة الإصدارات الرسمية على GitHub Releases"
                  className="py-3 px-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>صفحة الإصدارات (GitHub)</span>
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  إلغاء (Cancel)
                </button>
              </div>
            </>
          ) : null}

          {extraFooter}
        </div>
      </div>
    </div>
  );
};
