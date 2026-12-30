import React, { useState } from 'react';
import { 
  Cloud, 
  RefreshCw, 
  CheckCircle2, 
  ShieldCheck, 
  Database, 
  Wifi, 
  X,
  Server,
  Layers
} from 'lucide-react';

interface SyncCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SyncCenterModal: React.FC<SyncCenterModalProps> = ({ isOpen, onClose }) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'SYNCED' | 'SYNCING'>('SYNCED');

  if (!isOpen) return null;

  const handleManualSync = () => {
    setIsSyncing(true);
    setSyncStatus('SYNCING');
    setTimeout(() => {
      setIsSyncing(false);
      setSyncStatus('SYNCED');
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4" dir="rtl">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-100">مركز المزامنة السحابية وبوابة المعمل</h2>
              <span className="text-xs text-slate-400">حالة قاعدة بيانات PostgreSQL SOT وبوابة Edge</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">حالة مصدر الحقيقة المركزي:</span>
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                PostgreSQL Connected (SOT)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">بوابة معمل النجاح الرئيسي:</span>
              <span className="text-xs font-bold text-emerald-400">🟢 Online (16 Workstations)</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">بوابة معمل فرع مدينة بدر:</span>
              <span className="text-xs font-bold text-emerald-400">🟢 Online (15 Workstations)</span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">طابور المزامنة بدون إنترنت (Offline Queue):</span>
              <span className="text-xs font-bold text-slate-200 font-mono">0 Pending Events</span>
            </div>
          </div>

          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 cursor-pointer"
          >
            {isSyncing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                <span>جاري التحقق من التزامن والمطابقة...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>مزامنة فورية الآن (Force Sync)</span>
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-center text-xs text-slate-500">
          معمارية Offline-First المعتمدة تضمن استمرار المعامل دون انقطاع حتى عند انقطاع الإنترنت.
        </div>
      </div>
    </div>
  );
};
