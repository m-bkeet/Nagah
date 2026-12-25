import React, { useEffect, useState } from 'react';
import { Cloud, X, CheckCircle2 } from 'lucide-react';
import { GoogleDriveService } from '../services/googleDrive';
import { useAuth } from '../context/AuthContext';
import { useCenter } from '../context/CenterContext';

const DRIVE_PROMPT_DISMISSED_KEY = 'nagah_drive_startup_prompt_dismissed_v1';

export const GoogleDriveStartupPrompt: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useCenter();
  const [visible, setVisible] = useState(false);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setVisible(false);
      return;
    }
    const role = String((user as any).role || '').toLowerCase();
    const isAdminOrStaff = ['super_admin', 'admin', 'branch_manager', 'staff'].includes(role);
    if (!isAdminOrStaff) return;
    if (!GoogleDriveService.isConfigured()) return;
    if (GoogleDriveService.isConnected()) return;

    try {
      const dismissed = localStorage.getItem(DRIVE_PROMPT_DISMISSED_KEY) === '1';
      if (dismissed) return;
    } catch {}

    const timer = setTimeout(() => {
      if (!GoogleDriveService.isConnected()) {
        setVisible(true);
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [isAuthenticated, user]);

  if (!visible) return null;

  const handleConnectNow = async () => {
    setConnecting(true);
    try {
      await GoogleDriveService.requestAccessToken();
      setVisible(false);
      showToast('تم ربط حساب Google Drive لحفظ النسخ والأرشيف والملفات الكبيرة بأمان ☁️', 'success');
    } catch (err: any) {
      showToast(err?.message || 'لم يكتمل الربط مع Google Drive، يمكنك المحاولة من الإعدادات', 'warning');
    } finally {
      setConnecting(false);
    }
  };

  const handleDismiss = (permanent: boolean) => {
    if (permanent) {
      try {
        localStorage.setItem(DRIVE_PROMPT_DISMISSED_KEY, '1');
      } catch {}
    }
    setVisible(false);
  };

  return (
    <div
      className="fixed bottom-4 left-4 z-[120] max-w-sm w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 rounded-2xl shadow-2xl p-3.5 text-xs animate-fadeIn"
      dir="rtl"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Cloud className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-black text-slate-900 dark:text-white text-[12px]">
              ربط Google Drive للنسخ والملفات الكبيرة
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
              اربط حساب Google في أول تشغيل لتخفيف الضغط عن Firestore وحفظ الأرشيف والمرفقات مجاناً.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => handleDismiss(false)}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer shrink-0"
          title="إغلاق"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 mt-3">
        <button
          type="button"
          onClick={handleConnectNow}
          disabled={connecting}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] cursor-pointer disabled:opacity-60"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{connecting ? 'جاري الربط...' : 'ربط Google Drive الآن'}</span>
        </button>
        <button
          type="button"
          onClick={() => handleDismiss(true)}
          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[10.5px] cursor-pointer"
        >
          لا تُظهر مجدداً
        </button>
      </div>
    </div>
  );
};
