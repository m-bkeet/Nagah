import React, { useEffect, useState } from 'react';
import { HardDrive, ShieldCheck } from 'lucide-react';
import { hasVaultConsent, saveVaultConsent } from '../services/localCourseVaultService';

export const LocalVaultConsentModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!hasVaultConsent()) {
      const timer = setTimeout(() => setIsOpen(true), 600);
      return () => clearTimeout(timer);
    }
  }, []);

  if (!isOpen) return null;

  const handleAccept = async () => {
    await saveVaultConsent(true);
    setIsOpen(false);
  };

  const handleLater = async () => {
    await saveVaultConsent(false);
    setIsOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[220] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
              حفظ سجل الكورس محلياً على جهازك
            </h3>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
              Local Course &amp; Session Vault Consent
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
          <p>
            نستخدم ذاكرة المتصفح الآمنة لحفظ حضور الحصة، الدرجات، وملف مجموعتك محلياً بحيث يعمل النظام بسرعة فائقة وبدون انقطاع أو استهلاك لكوتا السحابة، مع المزامنة التلقائية المجمّعة عند إنهاء الحصة أو الإغلاق.
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/70 dark:border-slate-700/60 pt-2" dir="ltr">
            We store your active group bundle and session updates locally on this device for instant offline-ready speed and zero cloud waste, syncing cleanly in one batch at session end.
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleAccept}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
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
