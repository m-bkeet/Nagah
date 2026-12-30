import React, { useState } from 'react';
import { Lock, KeyRound, X, Loader2, Eye, EyeOff } from 'lucide-react';
import { useCenter } from '../context/CenterContext';
import { request } from '../services/api';

interface AdminPasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const normalizeArabicDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

export const AdminPasscodeModal: React.FC<AdminPasscodeModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const { showToast } = useCenter();
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [trustDevice, setTrustDevice] = useState(true);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isOpen) return null;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeArabicDigits(passcode).trim();
    if (!cleaned || isVerifying) return;
    setIsVerifying(true);
    setError('');

    try {
      const res = await request<{ verified: boolean }>('/auth/verify-passcode', {
        method: 'POST',
        body: JSON.stringify({ passcode: cleaned })
      });

      if (res?.verified) {
        sessionStorage.setItem('nagah_admin_passcode_unlocked', 'true');
        if (trustDevice) {
          try {
            localStorage.setItem('nagah_admin_passcode_unlocked', 'true');
          } catch {}
        }
        showToast('تم التحقق بنجاح! تم فتح بوابة الإدارة 🔓', 'success');
        setPasscode('');
        onSuccess();
      } else {
        setError('الرقم السري غير صحيح! يرجى المحاولة مرة أخرى.');
        setPasscode('');
      }
    } catch (err: any) {
      const rawMsg = String(err?.message || '');
      if (/failed to fetch|networkerror|load failed/i.test(rawMsg)) {
        setError('تعذر الاتصال بالخادم للتحقق من الرقم السري — أعد تحديث الصفحة أو تأكد من تشغيل السيرفر المحلي / ربط API_ORIGIN في Cloudflare.');
      } else {
        setError(rawMsg || 'الرقم السري غير صحيح! يرجى المحاولة مرة أخرى.');
      }
      setPasscode('');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-white/60 dark:bg-slate-900/55 backdrop-blur-sm animate-fadeIn"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-500/40 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl shadow-slate-900/15 relative space-y-6 text-right text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto shadow-lg shadow-amber-500/10">
            <Lock className="w-8 h-8 animate-pulse" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">
            حماية لوحة تحكم المنصة والإدارة 🔐
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            هذه المنطقة مخصصة لإدارة المركز ومسؤولي المنصة فقط. يتم التحقق من الرقم السري بأمان عبر الخادم.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/40 rounded-2xl text-rose-700 dark:text-rose-300 text-xs text-center font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              الرقم السري لدخول الإدارة
            </label>
            <div className="relative">
              <KeyRound className="w-5 h-5 text-amber-600 dark:text-amber-400 absolute right-3.5 top-3" />
              <input
                type={showPasscode ? 'text' : 'password'}
                dir="ltr"
                inputMode="numeric"
                required
                autoFocus
                disabled={isVerifying}
                value={passcode}
                onChange={(e) => { setPasscode(normalizeArabicDigits(e.target.value)); setError(''); }}
                placeholder="أدخل الرقم السري..."
                className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl pr-11 pl-11 py-3 text-slate-900 dark:text-slate-100 text-base font-mono focus:outline-none focus:border-amber-500 text-center tracking-widest disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                className="absolute left-3 top-2.5 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                aria-label={showPasscode ? 'إخفاء الرقم السري' : 'إظهار الرقم السري'}
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-bold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={trustDevice}
              onChange={(e) => setTrustDevice(e.target.checked)}
              className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
            />
            <span>تذكر هذا الجهاز كجهازي الشخصي (لا تفعّلها على أجهزة المعمل)</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isVerifying}
              className="flex-[2] py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{isVerifying ? 'جاري التحقق...' : 'تحقق ودخول 🔓'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
