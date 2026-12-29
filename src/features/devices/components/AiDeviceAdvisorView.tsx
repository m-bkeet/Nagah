import React, { useState } from 'react';
import { Sparkles, Bot, AlertTriangle, CheckCircle2, RefreshCw, Zap, Lightbulb } from 'lucide-react';
import { LabDevice } from '../types/deviceTypes';

interface AiDeviceAdvisorViewProps {
  devices: LabDevice[];
  onOpenCommandModal: (device: LabDevice) => void;
}

export const AiDeviceAdvisorView: React.FC<AiDeviceAdvisorViewProps> = ({
  devices,
  onOpenCommandModal
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const needsUpdateDevice = devices.find((d) => d.status === 'NEEDS_UPDATE');
  const offlineDevice = devices.find((d) => d.status === 'OFFLINE');

  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-purple-950/40 p-5 rounded-3xl border border-purple-500/30 shadow-2xl space-y-4 font-sans text-right" dir="rtl">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 bg-purple-500/10 rounded-2xl border border-purple-500/30 text-purple-400">
            <Bot size={22} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-100 flex items-center gap-1.5">
              <span>مساعد الذكاء الاصطناعي لتحليل صحة وأداء المعامل (Nagah AI Lab Advisor)</span>
              <Sparkles size={16} className="text-amber-400" />
            </h2>
            <p className="text-xs text-slate-400">تحليل فوري مستمر لحالة نبضات الأجهزة وأداء الطلاب بالذكاء الاصطناعي</p>
          </div>
        </div>

        <button
          onClick={() => {
            setIsAnalyzing(true);
            setTimeout(() => setIsAnalyzing(false), 900);
          }}
          disabled={isAnalyzing}
          className="py-2 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-purple-950/40 active:scale-95 transition-all disabled:opacity-50"
        >
          {isAnalyzing ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <RefreshCw size={14} />
              <span>إعادة التحليل الآلي</span>
            </>
          )}
        </button>
      </div>

      {/* AI Diagnostic Insights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        {/* Insight 1: Agent Updates */}
        <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-rose-500/20 hover:border-rose-500/40 transition-colors space-y-2">
          <div className="flex items-center gap-2 text-rose-400 font-bold">
            <AlertTriangle size={16} />
            <span>تحديث معلق بالـ Agent:</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            الجهاز <strong className="text-amber-300 font-mono">{needsUpdateDevice?.id || 'LAB-A-04'}</strong> يعمل بإصدار v3.0.1 قديم وبحاجة للتحديث الهوائي الإصدار v3.2.0.
          </p>
          {needsUpdateDevice && (
            <button
              onClick={() => onOpenCommandModal(needsUpdateDevice)}
              className="mt-1 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl border border-rose-500/30 text-[11px] font-bold cursor-pointer transition-colors"
            >
              ترقية الجهاز الآن
            </button>
          )}
        </div>

        {/* Insight 2: Offline Warning */}
        <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-amber-500/20 hover:border-amber-500/40 transition-colors space-y-2">
          <div className="flex items-center gap-2 text-amber-400 font-bold">
            <Lightbulb size={16} />
            <span>تنبيه الاتصال بفرع بدر:</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            الجهاز <strong className="text-amber-300 font-mono">{offlineDevice?.id || 'LAB-BADR-02'}</strong> انقطعت نبضاته منذ ساعتين. يوصى بفحص كابل الشبكة بالمعمل.
          </p>
        </div>

        {/* Insight 3: Student Progress */}
        <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-emerald-500/20 hover:border-emerald-500/40 transition-colors space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <CheckCircle2 size={16} />
            <span>تحليل أداء الطالب A001:</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            الطالب محمد أحمد فتحي (<strong className="text-amber-300 font-mono">A001</strong>) أنجز التحدي بامتياز وبسرعة عالية، يوصى بنقله لمستوى أعلى.
          </p>
        </div>
      </div>
    </div>
  );
};
