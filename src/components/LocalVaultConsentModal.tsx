import React, { useEffect, useState } from 'react';
import { HardDrive, ShieldCheck, X } from 'lucide-react';
import { hasVaultConsent, getVaultConsentStatus, saveVaultConsent } from '../services/localCourseVaultService';

let vaultConsentDismissedInMemory = false;

export const LocalVaultConsentModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (vaultConsentDismissedInMemory) return;
    try {
      if (sessionStorage.getItem('nagah_vault_consent_later') === '1') return;
      const existing = getVaultConsentStatus();
      if (hasVaultConsent() || (existing && existing.accepted === false && existing.decidedAt && Date.now() - existing.decidedAt < 24 * 60 * 60 * 1000)) {
        return;
      }
    } catch {}
    const timer = setTimeout(() => {
      if (!vaultConsentDismissedInMemory) setIsOpen(true);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  if (!isOpen) return null;

  const handleAccept = () => {
    vaultConsentDismissedInMemory = true;
    setIsOpen(false);
    try {
      saveVaultConsent(true).catch(() => {});
    } catch {}
  };

  const handleLater = () => {
    vaultConsentDismissedInMemory = true;
    setIsOpen(false);
    try {
      saveVaultConsent(false).catch(() => {});
    } catch {}
  };

  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[9999] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto"
      dir="rtl"
      onClick={handleLater}
    >
      <div
        data-no-autofit="true"
        role="alertdialog"
        aria-modal="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-[440px] p-4 sm:p-5 shadow-2xl space-y-3.5 relative pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleLater}
          aria-label="إغلاق"
          className="absolute top-3 left-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3 pl-7">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 leading-snug">
              حفظ سجل الكورس محلياً على جهازك
            </h3>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
              Local Course &amp; Session Vault Consent
            </p>
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
          <p>
            نستخدم ذاكرة المتصفح الآمنة لحفظ حضور الحصة، الدرجات، وملف مجموعتك محلياً بحيث يعمل النظام بسرعة فائقة وبدون استهلاك لكوتا السحابة.
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/70 dark:border-slate-700/60 pt-1.5" dir="ltr">
            Stored locally for instant offline-ready speed and lower cloud usage.
          </p>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleAccept}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs cursor-pointer transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>موافق وحفظ محلياً (Allow)</span>
          </button>
          <button
            type="button"
            onClick={handleLater}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs cursor-pointer transition-colors"
          >
            لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
};
