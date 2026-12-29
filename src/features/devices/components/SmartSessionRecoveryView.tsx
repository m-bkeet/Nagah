import React, { useState } from 'react';
import { 
  Trash2, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  HardDrive, 
  RefreshCw, 
  Lock, 
  Building2, 
  Clock, 
  FileCheck,
  Zap
} from 'lucide-react';
import { LabDevice } from '../types/deviceTypes';

interface SmartSessionRecoveryViewProps {
  devices: LabDevice[];
  onTriggerActionNotice: (msg: string) => void;
}

export const SmartSessionRecoveryView: React.FC<SmartSessionRecoveryViewProps> = ({
  devices,
  onTriggerActionNotice
}) => {
  const [selectedCleanScope, setSelectedCleanScope] = useState<string[]>(['TEMP_FILES', 'DOWNLOADS', 'CACHE']);
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [cleanedTotalMb, setCleanedTotalMb] = useState<number>(0);

  const totalTempMb = devices.reduce((sum, d) => sum + d.specs.tempFilesSizeMb, 0);

  const toggleScope = (scope: string) => {
    if (selectedCleanScope.includes(scope)) {
      setSelectedCleanScope(selectedCleanScope.filter(s => s !== scope));
    } else {
      setSelectedCleanScope([...selectedCleanScope, scope]);
    }
  };

  const handleExecuteSessionCleanup = () => {
    setIsCleaning(true);
    setTimeout(() => {
      setIsCleaning(false);
      setCleanedTotalMb(totalTempMb);
      onTriggerActionNotice(`🧹 تم تنظيف أجهزة المعامل وتفريغ ${totalTempMb} MB بنجاح مع حماية ملفات Windows بالكامل`);
    }, 1200);
  };

  return (
    <div className="space-y-6 font-sans" dir="rtl">
      {/* Header Banner */}
      <div className="bg-[#0f172a] p-6 rounded-3xl border border-slate-800 shadow-2xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-950/80 rounded-2xl border border-emerald-800 text-emerald-400">
            <Trash2 size={24} />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">منظومة تنظيف وتفريغ مساحات الجلسات (Smart Session Cleanup)</h2>
            <p className="text-xs text-slate-400">
              تصفية ملفات التنزيلات والملفات المؤقتة للمشاريع البرمجية بعد انتهاء الحصة لضمان السرعة والأمان
            </p>
          </div>
        </div>

        {/* Protection Guarantee Alert */}
        <div className="p-4 bg-purple-950/40 border border-purple-800/60 rounded-2xl text-purple-200 text-xs flex items-start gap-3">
          <ShieldCheck size={20} className="text-purple-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="block text-white font-bold">ضمان حماية النظام والبرامج الأساسية (OS File Guard):</strong>
            <p className="text-slate-300 leading-relaxed">
              تلتزم هذه الخدمة بالمسح الآمن للملفات المؤقتة الخاصة بالجلسة فقط. يمنع منعاً باتاً مسح ملفات نظام Windows أو تعريفات الأجهزة أو البرامج الأساسية (VS Code, Python, Office).
            </p>
          </div>
        </div>
      </div>

      {/* Scope Controls & Cleanup Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric Cards */}
        <div className="bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-3">
          <span className="text-xs font-bold text-slate-400 block">إجمالي الملفات المؤقتة بالمعامل:</span>
          <div className="text-2xl font-black font-mono text-amber-300">
            {totalTempMb} MB <span className="text-xs text-slate-500 font-sans">({(totalTempMb / 1024).toFixed(2)} GB)</span>
          </div>
          <span className="text-[11px] text-slate-500 block">موزعة على {devices.length} أجهزة في معمل A وفرع بدر</span>
        </div>

        {/* Scope Checkboxes */}
        <div className="md:col-span-2 bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-3">
          <h3 className="text-xs font-black text-white">تحديد عناصر التنظيف المسموح بها:</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {[
              { id: 'TEMP_FILES', label: 'الملفات المؤقتة (%TEMP%)' },
              { id: 'DOWNLOADS', label: 'مجلد التنزيلات الحالية' },
              { id: 'CACHE', label: 'سجل المتصفح والكوكيز' },
              { id: 'WORKSPACE_TEMP', label: 'مؤقتات مشاريع الطلاب' },
              { id: 'LOGS', label: 'سجلات الأخطاء المحلية' },
            ].map((scope) => {
              const isChecked = selectedCleanScope.includes(scope.id);
              return (
                <button
                  key={scope.id}
                  onClick={() => toggleScope(scope.id)}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between font-bold ${
                    isChecked
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span>{scope.label}</span>
                  {isChecked ? <CheckCircle2 size={16} className="text-emerald-400" /> : <div className="w-4 h-4 rounded-full border border-slate-700" />}
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleExecuteSessionCleanup}
              disabled={isCleaning}
              className="py-3 px-6 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 shadow-xl shadow-emerald-950/40 cursor-pointer disabled:opacity-50"
            >
              {isCleaning ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>جاري تشغيل محرك التنظيف الآمن...</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>تنظيف كافة أجهزة المعمل فوراً</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
