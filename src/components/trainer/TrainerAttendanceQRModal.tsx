import React, { useState, useEffect } from 'react';
import { X, QrCode, RefreshCw, Sparkles, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import QRCode from 'qrcode';

interface TrainerAttendanceQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  groupName?: string;
  onShowToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export const TrainerAttendanceQRModal: React.FC<TrainerAttendanceQRModalProps> = ({
  isOpen,
  onClose,
  groupId,
  groupName = 'المجموعة التدريبية',
  onShowToast
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [tokenCode, setTokenCode] = useState<string>('');
  const [countdown, setCountdown] = useState<number>(30);
  const [scannedCount, setScannedCount] = useState<number>(0);

  const generateNewToken = async () => {
    const randomHash = Math.random().toString(36).substring(2, 8).toUpperCase();
    const token = `ATT-${groupId}-${Date.now().toString(36)}-${randomHash}`;
    setTokenCode(token);
    setCountdown(30);

    const checkInUrl = `${window.location.origin}/?view=student_portal&checkin=${token}&group=${groupId}`;
    try {
      const url = await QRCode.toDataURL(checkInUrl, { width: 320, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } });
      setQrDataUrl(url);
    } catch {
      setQrDataUrl('');
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    generateNewToken();

    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          generateNewToken();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, groupId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-amber-500/40 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative space-y-5 text-right text-slate-900 dark:text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto shadow-lg shadow-amber-500/10">
            <QrCode className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">
            QR كود تسجيل الحضور الذكي ⚡
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مجموعة: <strong className="text-amber-600 dark:text-amber-400">{groupName}</strong> | يتم تحديث الكود كل 30 ثانية لأمان الحضور
          </p>
        </div>

        {/* QR Display Frame */}
        <div className="bg-white p-4 rounded-3xl border-2 border-amber-400/50 shadow-inner flex flex-col items-center justify-center relative">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Attendance QR" className="w-64 h-64 object-contain rounded-2xl" />
          ) : (
            <div className="w-64 h-64 flex items-center justify-center text-slate-400 text-xs font-bold">
              جاري توليد الكود...
            </div>
          )}

          <div className="mt-3 flex items-center gap-3 w-full justify-between px-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              <span>تم تسجيل الحضور: {scannedCount} طالب</span>
            </span>
            <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-xl border border-amber-200 dark:border-amber-800">
              تحديث خلال: {countdown} ثانية
            </span>
          </div>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={generateNewToken}
            className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تحديث الكود فوراً</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setScannedCount(prev => prev + 1);
              onShowToast('تم محاكاة تسجيل حضور طالب بنجاح! ✨', 'success');
            }}
            className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>محاكاة تسجيل طالب</span>
          </button>
        </div>
      </div>
    </div>
  );
};
