import React, { useEffect, useState } from 'react';
import { FolderPlus, HardDrive, ShieldCheck, X } from 'lucide-react';
import { hasVaultConsent, getVaultConsentStatus, saveVaultConsent } from '../services/localCourseVaultService';
import { getLaptopStorageStatus, pickLaptopDirectory } from '../services/laptopLocalStorage';
import { attachQuotaGatewayLifecycle } from '../services/quotaGatewayService';
import {
  DEFAULT_LAB_STORAGE_PATH,
  getConfiguredWorkspaceRoot,
  hasTrainerStorageOneTimeApproval,
  setConfiguredWorkspaceRoot
} from '../services/nagahLocalWorkspace';

let vaultConsentDismissedInMemory = false;

export const LocalVaultConsentModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [canPickDesktopFolder, setCanPickDesktopFolder] = useState(false);
  const [linkedFolderName, setLinkedFolderName] = useState<string | null>(null);
  const [selectedStoragePath, setSelectedStoragePath] = useState<string>(() => getConfiguredWorkspaceRoot() || DEFAULT_LAB_STORAGE_PATH);
  const [pickingFolder, setPickingFolder] = useState(false);

  const isTrainerOrLabSurface = () => {
    if (typeof window === 'undefined') return false;
    const s = (window.location.search || '').toLowerCase();
    const p = (window.location.pathname || '').toLowerCase();
    return (
      p.includes('/trainer') ||
      s.includes('trainer') ||
      Boolean(sessionStorage.getItem('nagah_trainer_portal_token') || localStorage.getItem('nagah_trainer_portal_token'))
    );
  };

  useEffect(() => {
    if (vaultConsentDismissedInMemory) return;
    try {
      if (sessionStorage.getItem('nagah_vault_consent_later') === '1') return;
      const existing = getVaultConsentStatus();
      const trainerNeedsOneTimeFolderApproval = isTrainerOrLabSurface() && !hasTrainerStorageOneTimeApproval();
      if (
        !trainerNeedsOneTimeFolderApproval &&
        (hasVaultConsent() ||
          (existing && existing.accepted === false && existing.decidedAt && Date.now() - existing.decidedAt < 24 * 60 * 60 * 1000))
      ) {
        return;
      }
    } catch {}
    const timer = setTimeout(() => {
      if (vaultConsentDismissedInMemory) return;
      setIsOpen(true);
      getLaptopStorageStatus()
        .then((status) => {
          setLinkedFolderName(status.folderName || status.diskBridgeDir || null);
          setCanPickDesktopFolder(
            Boolean(status.supportsFolderPicker && !status.isEmbeddedIframe)
          );
        })
        .catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  if (!isOpen) return null;

  const handleAccept = () => {
    vaultConsentDismissedInMemory = true;
    setIsOpen(false);
    try {
      const targetPath = (selectedStoragePath || DEFAULT_LAB_STORAGE_PATH).trim() || DEFAULT_LAB_STORAGE_PATH;
      setConfiguredWorkspaceRoot(targetPath);
      const labAgent = (window as any).nagahLabAgent;
      if (labAgent && typeof labAgent.provisionFolders === 'function') {
        labAgent.provisionFolders({ rootPath: targetPath, relativePaths: ['data', 'media-inbox'] }).catch(() => {});
      }
      saveVaultConsent(true).catch(() => {});
      attachQuotaGatewayLifecycle();
    } catch {}
  };

  const handlePickDesktopFolder = async () => {
    setPickingFolder(true);
    try {
      const res = await pickLaptopDirectory();
      if (res.success && res.folderName) {
        setLinkedFolderName(res.folderName);
        setSelectedStoragePath(res.folderName);
        setConfiguredWorkspaceRoot(res.folderName);
        setCanPickDesktopFolder(false);
        vaultConsentDismissedInMemory = true;
        setIsOpen(false);
        saveVaultConsent(true).catch(() => {});
        attachQuotaGatewayLifecycle();
        window.dispatchEvent(new Event('nagah-local-vault-updated'));
      }
    } catch {
      // ignore user cancel
    } finally {
      setPickingFolder(false);
    }
  };

  const handleLater = () => {
    vaultConsentDismissedInMemory = true;
    setIsOpen(false);
    try {
      sessionStorage.setItem('nagah_vault_consent_later', '1');
      saveVaultConsent(false).catch(() => {});
    } catch {}
  };

  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[9999] bg-slate-900/35 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto"
      dir="rtl"
      onClick={handleLater}
    >
      <div
        data-no-autofit="true"
        role="alertdialog"
        aria-modal="true"
        className="bg-gradient-to-br from-white via-[#faf8ff] to-slate-50 border border-slate-200/95 rounded-3xl w-full max-w-[480px] p-5 sm:p-6 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.16)] space-y-4 relative pointer-events-auto text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleLater}
          aria-label="إغلاق"
          className="absolute top-3.5 left-3.5 p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3 pl-7">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 shadow-xs">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
              إعداد مجلد التخزين المحلي للمعمل لمرة واحدة
            </h3>
            <p className="text-[11px] font-bold text-slate-500" dir="ltr">
              Local-First Lab Storage &amp; Media Inbox ({DEFAULT_LAB_STORAGE_PATH})
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed bg-white/90 p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <p>
            يتم حفظ بيانات الطلاب والاختبارات وتسليمات المعمل محلياً داخل <code className="font-mono font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded" dir="ltr">{DEFAULT_LAB_STORAGE_PATH}</code> (<code className="font-mono text-[11px]" dir="ltr">data</code> + <code className="font-mono text-[11px]" dir="ltr">media-inbox</code>) مع بديل تلقائي آمن إلى <code className="font-mono text-[11px]" dir="ltr">AppData</code> في حال عدم توفر القرص <code className="font-mono text-[11px]" dir="ltr">E:</code>.
          </p>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
              المسار المحلي الافتراضي للمدرب والمعمل:
            </label>
            <input
              type="text"
              dir="ltr"
              value={selectedStoragePath}
              onChange={(e) => setSelectedStoragePath(e.target.value)}
              placeholder="E:\NagahLab"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 focus:border-amber-500 focus:bg-white text-slate-900 font-mono text-xs font-bold focus:outline-none"
            />
          </div>

          {linkedFolderName && (
            <p className="text-[11px] font-bold text-emerald-700">
              ✅ المجلد المربوط حالياً: {linkedFolderName}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleAccept}
            className="flex-1 min-w-[185px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-[0.98] text-white font-black text-xs cursor-pointer transition-all shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>موافقة واعتماد المسار لمرة واحدة</span>
          </button>
          {canPickDesktopFolder && (
            <button
              type="button"
              disabled={pickingFolder}
              onClick={handlePickDesktopFolder}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 font-extrabold text-xs cursor-pointer transition-colors disabled:opacity-50"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{pickingFolder ? 'جاري الاختيار...' : 'اختيار مجلد آخر'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLater}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
          >
            لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
};
