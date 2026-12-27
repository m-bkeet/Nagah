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
  RotateCcw
} from 'lucide-react';
import { UpdateRingPhase, UpdateProgressInfo } from './LogoUpdateProgressRing';

interface DesktopAutoUpdateNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  updateInfo: UpdateProgressInfo & { downloadUrl?: string; releaseNotes?: string };
  onStartAutoUpdate: () => void;
  onDismiss: () => void;
}

export const DesktopAutoUpdateNotificationModal: React.FC<DesktopAutoUpdateNotificationModalProps> = ({
  isOpen,
  onClose,
  updateInfo,
  onStartAutoUpdate,
  onDismiss
}) => {
  if (!isOpen) return null;

  const phase = updateInfo.updatePhase;
  const pct = updateInfo.downloadProgressPct || 0;
  const version = updateInfo.stagedVersion || '1.3.1';

  const modalContent = (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[100070] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 font-sans dir-rtl text-right"
      dir="rtl"
      onClick={onClose}
    >
      <div
        data-no-autofit="true"
        role="alertdialog"
        aria-modal="true"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md animate-pulse">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                تحديث تلقائي جديد متوفر (v{version})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                منصة النجاح للتدريب والاستشارات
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

        <div className="space-y-3 text-xs">
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            اكتشف النظام إصداراً جديداً. يتم فحص الملفات وتحديث المنصة أوتوماتيكياً في الخلفية لضمان استقرار المعمل وأمان الاتصال.
          </p>

          {/* Progress Bar */}
          {phase === 'downloading' && (
            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-300">
                <span>جاري تنزيل ملفات التحديث...</span>
                <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">{pct}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300 rounded-full"
                  style={{ width: `${Math.max(6, pct)}%` }}
                />
              </div>
            </div>
          )}

          {phase === 'installed' && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              <span>تم الانتهاء من التحديث بنجاح! هل تريد إعادة تشغيل التطبيق الآن لتطبيق التغييرات؟</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onDismiss}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            لاحقاً (عند الإغلاق)
          </button>

          {phase === 'installed' ? (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تشغيل الآن</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartAutoUpdate}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>تحديث وتثبيت فوراً</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
