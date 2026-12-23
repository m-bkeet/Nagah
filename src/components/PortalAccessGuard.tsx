import React, { useEffect, useRef } from 'react';
import { Lock, ArrowRight } from 'lucide-react';
import {
  ClientPortalFlags,
  reportBlockedAttempt,
  usePortalControl
} from '../hooks/usePortalControl';

interface PortalAccessGuardProps {
  portalKey: keyof ClientPortalFlags;
  portalLabel: string;
  onBack: () => void;
  children: React.ReactNode;
}

export const PortalAccessGuard: React.FC<PortalAccessGuardProps> = ({
  portalKey,
  portalLabel,
  onBack,
  children
}) => {
  const { control, loaded } = usePortalControl(false);
  const reportedRef = useRef(false);

  const isClosed = loaded && control.portals[portalKey] === false;

  useEffect(() => {
    if (isClosed && !reportedRef.current) {
      reportedRef.current = true;
      reportBlockedAttempt(portalLabel, 'محاولة فتح البوابة');
    }
  }, [isClosed, portalLabel]);

  if (isClosed) {
    return (
      <div
        className="min-h-[100dvh] w-full flex items-center justify-center p-4 bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white"
        dir="rtl"
      >
        <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-3xl shadow-2xl p-6 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black">{portalLabel} مغلقة مؤقتاً</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {control.maintenanceMessage}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
