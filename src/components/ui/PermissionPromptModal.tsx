import React from 'react';
import { Camera, Mic, Bell, ShieldCheck, X, AlertTriangle, ExternalLink } from 'lucide-react';
import { PermissionType, PermissionStatus } from '../../core/permissions/PermissionManager';

interface PermissionPromptModalProps {
  isOpen: boolean;
  type: PermissionType;
  featureName: string;
  explanation: string;
  status: PermissionStatus;
  onConfirm: () => void;
  onCancel: () => void;
}

export const PermissionPromptModal: React.FC<PermissionPromptModalProps> = ({
  isOpen,
  type,
  featureName,
  explanation,
  status,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'camera':
        return <Camera className="w-8 h-8 text-indigo-400" />;
      case 'microphone':
        return <Mic className="w-8 h-8 text-cyan-400" />;
      case 'notifications':
        return <Bell className="w-8 h-8 text-amber-400" />;
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'camera':
        return 'إذن استخدام الكاميرا';
      case 'microphone':
        return 'إذن استخدام الميكروفون والصوت';
      case 'notifications':
        return 'إذن استلام التنبيهات الفورية';
    }
  };

  const isBlockedOrDenied = status === 'denied' || status === 'blocked';

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 font-sans select-none" dir="rtl">
      <div className="bg-slate-900 border border-slate-700/80 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150 space-y-5">
        
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 shadow-md">
              {getIcon()}
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-400 tracking-wide block">
                {featureName || 'ميزة منصة النجاح'}
              </span>
              <h3 className="text-base font-black text-white">{getTitle()}</h3>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-1 text-slate-400 hover:text-white rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Explanation Card */}
        <div className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800 space-y-2 text-xs leading-relaxed text-slate-300">
          <div className="flex items-center gap-1.5 text-slate-200 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>لماذا نحتاج هذا الإذن؟</span>
          </div>
          <p>{explanation || 'لتمكين التشغيل التفاعلي السلس للميزة دون مقاطعة الحصة التدريبية.'}</p>
        </div>

        {/* Privacy Note */}
        <div className="text-[11px] text-slate-400 bg-indigo-950/30 border border-indigo-500/20 p-3 rounded-xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>تلتزم منصة النجاح بالخصوصية التامة — لا يتم تسجيل أو إرسال أي وسائط دون إذنك.</span>
        </div>

        {/* Denied / Blocked Helper if applicable */}
        {isBlockedOrDenied && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>تم حظر الإذن في المتصفح سابقاً</span>
            </div>
            <p className="text-[11px] text-slate-300">
              لتفعيل الإذن: انقر على أيقونة القفل 🔒 أو الإعدادات بجانب شريط العنوان في المتصفح وقم بتغيير خيار ({getTitle()}) إلى "سماح / Allow".
            </p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
          >
            إلغاء الآن
          </button>
          
          <button
            onClick={onConfirm}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-2 active:scale-95"
          >
            <span>متابعة ومنح الإذن</span>
          </button>
        </div>

      </div>
    </div>
  );
};
